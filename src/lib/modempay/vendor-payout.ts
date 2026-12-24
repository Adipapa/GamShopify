import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

type PayoutResult = { status: string; message?: string };

export async function dispatchVendorPayout(orderId: string): Promise<PayoutResult> {
  if (!env.MODEMPAY_SECRET_KEY) return { status: "not_configured" };
  const admin = createAdminClient();
  const { data: order } = await admin.from("orders")
    .select("id,owner_id,store_id,status,payment_status,subtotal,delivery_fee,total,currency")
    .eq("id", orderId).maybeSingle();
  if (!order) return { status: "order_not_found" };
  if (order.status !== "completed" || order.payment_status !== "paid") return { status: "not_eligible" };

  const { data: connection } = await admin.from("payment_connections")
    .select("status,metadata")
    .eq("store_id", order.store_id).eq("owner_id", order.owner_id).eq("provider", "modem_pay").maybeSingle();
  const details = (connection?.metadata ?? {}) as Record<string, unknown>;
  const accountNumber = typeof details.payout_account_number === "string" ? details.payout_account_number : "";
  const network = typeof details.settlement_network_code === "string" ? details.settlement_network_code : "";
  const beneficiaryName = typeof details.payout_beneficiary_name === "string" ? details.payout_beneficiary_name : "Vendora merchant";
  if (connection?.status !== "connected" || !accountNumber || !["1001", "1002"].includes(network)) {
    return { status: "wallet_not_configured" };
  }

  const { data: settledPayment } = await admin.from("payments")
    .select("amount")
    .eq("order_id", order.id)
    .eq("provider", "modem_pay")
    .eq("status", "paid")
    .maybeSingle();
  // Modem Pay rounds GMD payment amounts up to the next dalasi; that fraction
  // belongs to the merchant's item amount and is included in the vendor payout.
  const roundingRemainder = Math.max(0, Number(settledPayment?.amount || order.total) - Number(order.total || 0));
  const amount = Math.round((Number(order.subtotal) + Number(order.delivery_fee || 0) + roundingRemainder) * 100) / 100;
  const idempotencyKey = "vendora-order-" + order.id;
  const payoutBase = {
    order_id: order.id,
    owner_id: order.owner_id,
    store_id: order.store_id,
    amount,
    currency: order.currency || "GMD",
    network,
    account_number_last4: accountNumber.slice(-4),
    idempotency_key: idempotencyKey
  };

  if (amount < 10) {
    const { error } = await admin.from("vendor_payouts").insert({ ...payoutBase, status: "held_minimum", error_message: "Below Modem Pay's GMD 10 minimum. This amount requires accumulation or manual handling." });
    if (error && error.code !== "23505") console.error("[vendor-payout] could not record below-minimum payout", error);
    return { status: "held_minimum" };
  }

  const { data: payout, error: insertError } = await admin.from("vendor_payouts")
    .insert({ ...payoutBase, status: "initiating" }).select("id").single();
  if (insertError) {
    if (insertError.code === "23505") {
      const { data: existing } = await admin.from("vendor_payouts").select("status").eq("order_id", order.id).maybeSingle();
      return { status: existing?.status || "already_recorded" };
    }
    console.error("[vendor-payout] could not reserve payout", insertError);
    return { status: "record_failed", message: insertError.message };
  }

  const response = await fetch(env.MODEMPAY_API_BASE_URL + "/transfers", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey
    },
    body: JSON.stringify({
      amount,
      currency: order.currency || "GMD",
      network,
      account_number: accountNumber,
      beneficiary_name: beneficiaryName,
      narration: "Vendora order " + order.id,
      external_reference: idempotencyKey,
      metadata: { order_id: order.id, store_id: order.store_id, owner_id: order.owner_id }
    }),
    cache: "no-store"
  });

  const body = await response.json().catch(() => ({}));
  const transfer = body?.data ?? body;
  const providerStatus = typeof transfer?.status === "string" ? transfer.status : "";
  const mappedStatus = providerStatus === "completed" ? "completed"
    : providerStatus === "pending" ? "pending"
    : providerStatus === "pending_review" ? "pending_review"
    : providerStatus === "queued" ? "queued"
    : providerStatus === "failed" || providerStatus === "cancelled" ? "failed"
    : response.ok ? "pending" : "failed";

  // A timeout or 5xx may be ambiguous. Keep the reservation in 'initiating';
  // retrying with the same Idempotency-Key is safe, but never issue a fresh key.
  if (!response.ok && response.status >= 500) {
    await admin.from("vendor_payouts").update({
      error_message: "Modem Pay response was inconclusive; reconcile using the same idempotency key.",
      provider_payload: body,
      updated_at: new Date().toISOString()
    }).eq("id", payout.id);
    return { status: "initiating", message: "Provider response is inconclusive." };
  }

  const { error: updateError } = await admin.from("vendor_payouts").update({
    status: mappedStatus,
    provider_reference: typeof transfer?.id === "string" ? transfer.id : null,
    provider_payload: body,
    error_message: response.ok ? null : (body?.message || "Modem Pay rejected the payout."),
    paid_at: mappedStatus === "completed" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString()
  }).eq("id", payout.id);
  if (updateError) console.error("[vendor-payout] payout response could not be saved", updateError);
  if (mappedStatus === "completed" || mappedStatus === "failed") {
    const settlementUpdate = mappedStatus === "completed"
      ? { settlement_status: "reconciled", provider_settlement_reference: typeof transfer?.id === "string" ? transfer.id : null, settlement_note: null, settlement_at: new Date().toISOString() }
      : { settlement_status: "exception", provider_settlement_reference: typeof transfer?.id === "string" ? transfer.id : null, settlement_note: body?.message || "Modem Pay reported a failed vendor transfer.", settlement_at: null };
    const { error: paymentUpdateError } = await admin.from("payments").update(settlementUpdate)
      .eq("order_id", order.id).eq("provider", "modem_pay").eq("status", "paid");
    if (paymentUpdateError) console.error("[vendor-payout] automatic allocation reconciliation failed", paymentUpdateError);
  }
  if (!response.ok) console.error("[vendor-payout] Modem Pay payout failed", response.status, body);
  return { status: mappedStatus, ...(!response.ok ? { message: body?.message || "Modem Pay rejected the payout." } : {}) };
}
