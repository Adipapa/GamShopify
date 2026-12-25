import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

type PayoutResult = { status: string; message?: string };

export async function dispatchVendorPayout(orderId: string): Promise<PayoutResult> {
  if (!env.MODEMPAY_SECRET_KEY) return { status: "not_configured" };
  const admin = createAdminClient();
  const { data: order, error: orderError } = await admin.from("orders")
    .select("id,owner_id,store_id,status,payment_status,subtotal,delivery_fee,online_transaction_fee,commission_payer,total,currency")
    .eq("id", orderId).maybeSingle();
  if (orderError || !order) return { status: "order_not_found" };
  if (order.status === "cancelled" || order.payment_status !== "paid") return { status: "not_eligible" };

  // Never read the vendor's current settings here. The immutable snapshot was
  // captured when the order was created and cannot be redirected by a later edit.
  const { data: destination } = await admin.from("order_payout_destinations")
    .select("network,account_number,beneficiary_name")
    .eq("order_id", order.id).maybeSingle();
  const accountNumber = typeof destination?.account_number === "string" ? destination.account_number : "";
  const network = typeof destination?.network === "string" ? destination.network : "";
  const beneficiaryName = typeof destination?.beneficiary_name === "string" ? destination.beneficiary_name : "Vendora merchant";
  const { data: settledPayment } = await admin.from("payments")
    .select("amount")
    .eq("order_id", order.id)
    .eq("provider", "modem_pay")
    .eq("status", "paid")
    .maybeSingle();
  // Modem Pay rounds GMD payment amounts up to the next dalasi; the rounding
  // remainder belongs to the merchant and is included in the vendor payout.
  const roundingRemainder = Math.max(0, Number(settledPayment?.amount || order.total) - Number(order.total || 0));
  const vendorCommission = order.commission_payer === "vendor" ? Number(order.online_transaction_fee || 0) : 0;
  const amount = Math.max(0, Math.round((Number(order.subtotal) + Number(order.delivery_fee || 0) + roundingRemainder - vendorCommission) * 100) / 100);
  const currency = order.currency || "GMD";
  const accountLast4 = accountNumber.slice(-4);

  if (!accountNumber || !["1001", "1002"].includes(network)) {
    const reviewMessage = "No immutable payout destination snapshot exists for this order. Manual verification is required.";
    const { data: existingPayout } = await admin.from("vendor_payouts").select("id,status").eq("order_id", order.id).maybeSingle();
    if (existingPayout?.status === "completed") return { status: "completed" };
    if (existingPayout) {
      await admin.from("vendor_payouts").update({
        status: "destination_review", error_message: reviewMessage, updated_at: new Date().toISOString()
      }).eq("id", existingPayout.id);
    } else {
      await admin.from("vendor_payouts").insert({
        order_id: order.id, owner_id: order.owner_id, store_id: order.store_id,
        amount, currency, network: "unknown", account_number_last4: null,
        idempotency_key: "vendora-order-" + order.id, status: "destination_review",
        error_message: reviewMessage
      });
    }
    return { status: "destination_review", message: "This order has no locked payout destination and requires manual review." };
  }

  if (amount < 10) {
    const { error } = await admin.from("vendor_payouts").insert({
      order_id: order.id, owner_id: order.owner_id, store_id: order.store_id,
      amount, currency, network, account_number_last4: accountLast4,
      idempotency_key: "vendora-order-" + order.id, status: "held_minimum",
      error_message: "Below Modem Pay's GMD 10 minimum. This amount requires accumulation or manual handling."
    });
    if (error && error.code !== "23505") console.error("[vendor-payout] could not record below-minimum payout", error);
    return { status: "held_minimum" };
  }

  // Reserve before checking the balance so every paid order has a durable payout record.
  // The database serializes reservations per order. A new key is created only
  // after the preceding provider attempt is confirmed failed. Pending or
  // ambiguous attempts are always resumed with their original key.
  const { data: reservationResult, error: reserveError } = await admin.rpc("reserve_vendor_payout_attempt", {
    p_order_id: order.id,
    p_owner_id: order.owner_id,
    p_store_id: order.store_id,
    p_amount: amount,
    p_currency: currency,
    p_network: network,
    p_account_number_last4: accountLast4,
    p_account_number: accountNumber,
    p_beneficiary_name: beneficiaryName
  });
  const reservation = (Array.isArray(reservationResult) ? reservationResult[0] : reservationResult) as {
    payout_id: string;
    attempt_id: string;
    attempt_number: number;
    idempotency_key: string;
    payout_status: string;
    should_send: boolean;
  } | null;

  if (reserveError || !reservation) {
    console.error("[vendor-payout] could not reserve transfer attempt", reserveError);
    return { status: "reservation_failed", message: reserveError?.message };
  }
  if (!reservation.should_send) return { status: reservation.payout_status || "already_recorded" };

  // Modem Pay separates unsettled customer funds from spendable payout funds.
  // Quote the exact payout fee and only send once payout_balance covers amount + fee.
  let feeQuote: any;
  let balance: any;
  try {
    const authHeaders = { Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY, "Content-Type": "application/json" };
    const [feeResponse, balanceResponse] = await Promise.all([
      fetch(env.MODEMPAY_API_BASE_URL + "/transfers/fees", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ amount, currency, network }), cache: "no-store"
      }),
      fetch(env.MODEMPAY_API_BASE_URL + "/balances", {
        method: "GET", headers: { Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY }, cache: "no-store"
      })
    ]);
    feeQuote = await feeResponse.json().catch(() => ({}));
    balance = await balanceResponse.json().catch(() => ({}));
    if (!feeResponse.ok || !balanceResponse.ok) throw new Error("Could not verify Modem Pay payout fee and available balance.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not verify Modem Pay payout balance.";
    await admin.from("vendor_payout_attempts").update({ status: "awaiting_balance", error_message: message, updated_at: new Date().toISOString() }).eq("id", reservation.attempt_id);
    await admin.from("vendor_payouts").update({ status: "awaiting_balance", error_message: message, updated_at: new Date().toISOString() }).eq("id", reservation.payout_id);
    return { status: "awaiting_balance", message };
  }
  const feeData = feeQuote?.data ?? feeQuote;
  const balanceData = balance?.data ?? balance;
  const payoutFee = Number(feeData?.fee);
  const payoutBalance = Number(balanceData?.payout_balance);
  if (!Number.isFinite(payoutFee) || payoutFee < 0 || !Number.isFinite(payoutBalance)) {
    const message = "Modem Pay returned an unreadable payout fee or payout balance; no transfer was attempted.";
    await admin.from("vendor_payout_attempts").update({ status: "awaiting_balance", error_message: message, updated_at: new Date().toISOString() }).eq("id", reservation.attempt_id);
    await admin.from("vendor_payouts").update({ status: "awaiting_balance", error_message: message, updated_at: new Date().toISOString() }).eq("id", reservation.payout_id);
    return { status: "awaiting_balance", message };
  }
  if (payoutBalance + 0.000001 < amount + payoutFee) {
    const message = "Waiting for Modem Pay settlement. Spendable balance: " + payoutBalance.toFixed(2) + " GMD; required: " + (amount + payoutFee).toFixed(2) + " GMD including payout fee.";
    await admin.from("vendor_payout_attempts").update({ status: "awaiting_balance", error_message: message, updated_at: new Date().toISOString() }).eq("id", reservation.attempt_id);
    await admin.from("vendor_payouts").update({ status: "awaiting_balance", error_message: message, updated_at: new Date().toISOString() }).eq("id", reservation.payout_id);
    return { status: "awaiting_balance", message };
  }

  // Move the reserved attempt back to initiating immediately before the provider call.
  await admin.from("vendor_payout_attempts").update({ status: "initiating", error_message: null, updated_at: new Date().toISOString() }).eq("id", reservation.attempt_id);
  await admin.from("vendor_payouts").update({ status: "initiating", error_message: null, updated_at: new Date().toISOString() }).eq("id", reservation.payout_id);
  const externalReference = "vendora-" + order.id.replaceAll("-", "") + "-a" + reservation.attempt_number;
  let response: Response;
  let body: any;
  try {
    response = await fetch(env.MODEMPAY_API_BASE_URL + "/transfers", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": reservation.idempotency_key
      },
      body: JSON.stringify({
        amount,
        currency,
        network,
        account_number: accountNumber,
        beneficiary_name: beneficiaryName,
        narration: "Vendora order " + order.id,
        external_reference: externalReference,
        metadata: { order_id: order.id, store_id: order.store_id, owner_id: order.owner_id, payout_attempt_id: reservation.attempt_id }
      }),
      cache: "no-store"
    });
    body = await response.json().catch(() => ({}));
  } catch (error) {
    // Network failure is ambiguous. Leave the attempt initiating so a later
    // retry resumes the exact same Modem Pay idempotency key.
    const message = error instanceof Error ? error.message : "Network response was inconclusive.";
    await admin.from("vendor_payout_attempts").update({
      error_message: message, updated_at: new Date().toISOString()
    }).eq("id", reservation.attempt_id);
    await admin.from("vendor_payouts").update({
      error_message: "Modem Pay response was inconclusive; retry with the same idempotency key.",
      updated_at: new Date().toISOString()
    }).eq("id", reservation.payout_id);
    return { status: "initiating", message: "Provider response is inconclusive." };
  }

  const transfer = body?.data ?? body;
  const providerStatus = typeof transfer?.status === "string" ? transfer.status : "";
  const providerReference = typeof transfer?.id === "string" ? transfer.id
    : typeof transfer?.transfer_reference === "string" ? transfer.transfer_reference : null;
  const noTransfer503 = response.status === 503 && body?.code === "TRANSFER_NOT_PROCESSED";
  const ambiguousServerError = !response.ok && response.status >= 500 && !noTransfer503;
  const confirmedNoTransfer = !response.ok && !ambiguousServerError && !providerReference;
  const mappedStatus = ambiguousServerError || noTransfer503 ? "initiating"
    : providerStatus === "completed" ? "completed"
    : providerStatus === "pending" ? "pending"
    : providerStatus === "pending_review" ? "pending_review"
    : providerStatus === "queued" ? "queued"
    : providerStatus === "failed" || providerStatus === "cancelled" || confirmedNoTransfer ? "failed"
    : response.ok ? "pending" : "initiating";
  const message = body?.message || transfer?.failure_reason || (mappedStatus === "failed" ? "Modem Pay confirmed that this transfer was not sent." : null);
  const now = new Date().toISOString();
  const completedAt = mappedStatus === "completed" ? (typeof transfer?.updatedAt === "string" ? transfer.updatedAt : now) : null;

  const attemptUpdate = await admin.from("vendor_payout_attempts").update({
    status: mappedStatus,
    provider_reference: providerReference,
    provider_payload: body,
    error_message: mappedStatus === "failed" ? message : (mappedStatus === "initiating" ? "Provider response is inconclusive; resume with the same idempotency key." : null),
    completed_at: completedAt,
    updated_at: now
  }).eq("id", reservation.attempt_id);
  const payoutUpdate = await admin.from("vendor_payouts").update({
    status: mappedStatus,
    provider_reference: providerReference,
    provider_payload: body,
    error_message: mappedStatus === "failed" ? message : (mappedStatus === "initiating" ? "Provider response is inconclusive; resume with the same idempotency key." : null),
    paid_at: completedAt,
    updated_at: now
  }).eq("id", reservation.payout_id);
  if (attemptUpdate.error || payoutUpdate.error) {
    console.error("[vendor-payout] provider response could not be saved", attemptUpdate.error || payoutUpdate.error);
    return { status: "initiating", message: "Transfer result received but could not be fully saved; reconcile before retrying." };
  }

  if (mappedStatus === "completed" || mappedStatus === "failed") {
    const settlementUpdate = mappedStatus === "completed"
      ? { settlement_status: "reconciled", provider_settlement_reference: providerReference, settlement_note: null, settlement_at: now }
      : { settlement_status: "exception", provider_settlement_reference: providerReference, settlement_note: message || "Modem Pay reported a failed vendor transfer.", settlement_at: null };
    const { error: paymentUpdateError } = await admin.from("payments").update(settlementUpdate)
      .eq("order_id", order.id).eq("provider", "modem_pay").eq("status", "paid");
    if (paymentUpdateError) console.error("[vendor-payout] automatic allocation reconciliation failed", paymentUpdateError);
  }
  if (!response.ok || mappedStatus === "failed") console.error("[vendor-payout] Modem Pay payout did not complete", response.status, body);
  return { status: mappedStatus, ...(message ? { message } : {}) };
}
