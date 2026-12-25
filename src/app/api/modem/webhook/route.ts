import { NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { dispatchVendorPayout } from "@/lib/modempay/vendor-payout";

type ModemWebhook = {
  id?: string;
  event?: string;
  type?: string;
  payload?: Record<string, any>;
  data?: Record<string, any>;
};

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = (request.headers.get("x-modem-signature") || "").trim();
  const signatureKey = (request.headers.get("x-modem-signature-key") || "").trim();

  let event: ModemWebhook;
  try {
    event = JSON.parse(raw) as ModemWebhook;
  } catch {
    return NextResponse.json({ error: "Invalid event payload." }, { status: 400 });
  }

  // Per-payment callback_url deliveries use the API key-derived signing key
  // and identify that key with x-modem-signature-key. Account/platform webhooks
  // continue to use their configured webhook secrets.
  const isPaymentCallback = Boolean(signatureKey);
  let validSignature = false;
  if (isPaymentCallback) {
    const apiKey = env.MODEMPAY_SECRET_KEY?.trim() || "";
    if (apiKey && signatureKey === apiKey.slice(-4)) {
      const signingKey = createHash("sha256").update(apiKey).digest("hex");
      const expected = createHmac("sha512", signingKey).update(raw).digest("hex");
      const actualBuffer = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expected);
      validSignature = actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
    }
  } else {
    // Modem Pay sends standard account webhooks as { event, payload } and
    // Platforms webhooks as { type, data }. Each format has its own signing secret.
    const platformFormatForSignature = Boolean(event.type && event.data);
    const secrets = platformFormatForSignature
      ? [env.MODEMPAY_PLATFORM_WEBHOOK_SECRET, env.MODEMPAY_WEBHOOK_SECRET]
      : [env.MODEMPAY_WEBHOOK_SECRET, env.MODEMPAY_PLATFORM_WEBHOOK_SECRET];
    validSignature = secrets.some(secret => {
      if (!secret) return false;
      const expected = createHmac("sha512", secret).update(raw).digest("hex");
      const actualBuffer = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expected);
      return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
    });
  }
  if (!signature || !validSignature) {
    return NextResponse.json({ error: "Invalid or unconfigured webhook signature." }, { status: 400 });
  }

  const platformFormat = Boolean(event.type && event.data);
  const rawEventName = platformFormat
    ? ({ "payment_intent.succeeded": "charge.succeeded", "payment_intent.failed": "charge.failed", "payment_intent.cancelled": "charge.cancelled" } as Record<string, string>)[event.type!] || event.type!
    : event.event;
  const eventName = ({ "payment_intent.succeeded": "charge.succeeded", "payment_intent.failed": "charge.failed", "payment_intent.cancelled": "charge.cancelled" } as Record<string, string>)[String(rawEventName)] || rawEventName;
  const payload = platformFormat ? event.data : event.payload;
  if (!payload || !eventName) return NextResponse.json({ received: true, ignored: true });

  const admin = createAdminClient();

  // One-time premium storefront template purchases are separate from customer orders.
  const templatePurchaseId = payload.metadata?.template_purchase_id;
  if (templatePurchaseId && ["charge.succeeded", "charge.failed", "charge.cancelled"].includes(eventName)) {
    const { data: purchase } = await admin.from("store_template_purchases")
      .select("id,status,provider_reference,amount,currency,store_id,template_id")
      .eq("id", templatePurchaseId).maybeSingle();
    if (!purchase) return NextResponse.json({ received: true, unmatched: true });
    if (purchase.status === "paid") return NextResponse.json({ received: true, duplicate: true });
    const amountMatches = Number(payload.amount) === Number(purchase.amount);
    const currencyMatches = String(payload.currency || "").toUpperCase() === String(purchase.currency || "GMD").toUpperCase();
    const referenceMatches = !purchase.provider_reference || purchase.provider_reference === payload.payment_intent_id;
    if (!amountMatches || !currencyMatches || !referenceMatches) {
      console.error("[template-purchase] webhook mismatch", { purchaseId: purchase.id, amount: payload.amount, currency: payload.currency });
      return NextResponse.json({ received: true, mismatch: true });
    }
    if (eventName === "charge.succeeded") {
      if (platformFormat && payload.status !== "completed") return NextResponse.json({ received: true, ignored: true });
      const { data: updated, error } = await admin.from("store_template_purchases").update({
        status: "paid", paid_at: new Date().toISOString(), provider_payload: event, updated_at: new Date().toISOString()
      }).eq("id", purchase.id).eq("status", "pending").select("id").maybeSingle();
      if (error) {
        console.error("[template-purchase] entitlement update failed", error);
        return NextResponse.json({ error: "Template payment could not be recorded." }, { status: 500 });
      }
      return NextResponse.json({ received: true, templateUnlocked: !!updated, duplicate: !updated });
    }
    await admin.from("store_template_purchases").update({
      status: eventName === "charge.cancelled" ? "cancelled" : "failed",
      provider_payload: event, updated_at: new Date().toISOString()
    }).eq("id", purchase.id).eq("status", "pending");
    return NextResponse.json({ received: true, templatePaymentFailed: true });
  }

  // Payment-first customer checkout: create the real order only after this signed event.
  const checkoutSessionId = payload.metadata?.checkout_session_id || payload.metadata?.session_id;
  if (checkoutSessionId && ["charge.succeeded","charge.failed","charge.cancelled"].includes(eventName)) {
    if (!payload.payment_intent_id) return NextResponse.json({ received: true, ignored: true });
    if (eventName === "charge.succeeded") {
      if (platformFormat && payload.status !== "completed") return NextResponse.json({ received: true, ignored: true });
      const eventId = event.id || request.headers.get("modempay-event-id") || null;
      const { data: finalized, error: finalizeError } = await admin.rpc("finalize_paid_checkout_session", {
        p_session_id: checkoutSessionId,
        p_payment_intent_id: payload.payment_intent_id,
        p_amount: Number(payload.amount),
        p_currency: String(payload.currency || "GMD"),
        p_event_id: eventId,
        p_provider_payload: event
      });
      if (finalizeError || !finalized?.order_id) {
        console.error("[modempay] paid checkout could not be finalized", { sessionId: checkoutSessionId, message: finalizeError?.message });
        return NextResponse.json({ error: "Paid checkout could not be finalized." }, { status: 500 });
      }
      if (!finalized.already_paid) {
        const totalText = new Intl.NumberFormat("en-GM", { style: "currency", currency: String(payload.currency || "GMD") }).format(Number(finalized.total));
        const { error: noticeError } = await admin.from("merchant_notifications").insert({
          owner_id: finalized.owner_id,
          store_id: finalized.store_id,
          order_id: finalized.order_id,
          title: "New paid order " + finalized.order_number,
          body: String(finalized.customer_name || "A customer") + " placed an order · " + totalText,
          href: "/dashboard/orders"
        });
        if (noticeError) console.error("[notifications] paid order alert failed", noticeError);
      }
      // Attempt the vendor payout after payment confirmation. The dispatcher waits until Modem Pay's settled payout balance covers the transfer and fee.
      const payout = await dispatchVendorPayout(finalized.order_id);
      if (["failed", "initiating", "reservation_failed", "wallet_not_configured", "not_configured"].includes(payout.status)) {
        console.error("[modempay] immediate vendor payout requires attention", { orderId: finalized.order_id, status: payout.status, message: payout.message });
      }
      return NextResponse.json({ received: true, orderCreated: true, duplicate: !!finalized.already_paid, payoutStatus: payout.status });
    }
    await admin.from("checkout_sessions").update({
      status: eventName === "charge.cancelled" ? "cancelled" : "failed",
      provider_payload: event,
      updated_at: new Date().toISOString()
    }).eq("id", checkoutSessionId).eq("provider_reference", payload.payment_intent_id).eq("status", "pending");
    return NextResponse.json({ received: true, checkoutFailed: true });
  }

  // Keep Vendora subscription billing working through the same account-level webhook.
  if (eventName === "paymentrequest.success" || eventName === "invoice.overdue") {
    if (!payload.id) return NextResponse.json({ received: true, ignored: true });
    const { data: invoice } = await admin.from("subscription_invoices")
      .select("id,subscription_id,plan_code,status,trial_conversion,period_start,period_end")
      .eq("provider_invoice_id", payload.id).maybeSingle();

    if (!invoice) return NextResponse.json({ received: true, unmatched: true });

    if (eventName === "invoice.overdue") {
      if (invoice.status !== "paid") {
        await admin.from("subscription_invoices")
          .update({ status: "overdue", provider_payload: event })
          .eq("id", invoice.id).neq("status", "paid");
      }
      return NextResponse.json({ received: true });
    }

    const paidAt = typeof payload.paid_date === "string" ? payload.paid_date : new Date().toISOString();
    const { data: changed } = await admin.from("subscription_invoices")
      .update({ status: "paid", paid_at: paidAt, provider_payload: event })
      .eq("id", invoice.id).neq("status", "paid").select("id").maybeSingle();

    if (!changed) return NextResponse.json({ received: true, duplicate: true });

    const { data: subscription } = await admin.from("subscriptions")
      .select("id,status,current_period_end").eq("id", invoice.subscription_id).maybeSingle();

    if (subscription) {
      const now = new Date();
      const periodStart = subscription.current_period_end && new Date(subscription.current_period_end) > now
        ? new Date(subscription.current_period_end) : now;
      const periodEnd = new Date(periodStart);
      periodEnd.setUTCMonth(periodEnd.getUTCMonth() + 1);
      await admin.from("subscription_invoices").update({
        period_start: periodStart.toISOString(), period_end: periodEnd.toISOString()
      }).eq("id", invoice.id);
      await admin.from("subscriptions").update({
        plan_code: invoice.plan_code,
        status: "active",
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        trial_converted_at: invoice.trial_conversion ? paidAt : undefined,
        past_due_since: null,
        cancelled_at: null,
        cancel_at_period_end: false,
        updated_at: now.toISOString()
      }).eq("id", subscription.id);
    }
    return NextResponse.json({ received: true });
  }

  // Vendor payout lifecycle events are reconciled against the exact attempt.
  if (["transfer.succeeded", "transfer.failed", "transfer.reversed", "transfer.flagged", "transfer.queued", "transfer.cancelled"].includes(eventName)) {
    const transferId = payload.id;
    if (!transferId && !payload.external_reference) return NextResponse.json({ received: true, ignored: true });
    let attempt = null as { id: string; payout_id: string; status: string; external_reference: string } | null;
    if (transferId) {
      const { data } = await admin.from("vendor_payout_attempts")
        .select("id,payout_id,status,external_reference")
        .eq("provider_reference", transferId).maybeSingle();
      attempt = data;
    }
    if (!attempt && payload.external_reference) {
      const { data } = await admin.from("vendor_payout_attempts")
        .select("id,payout_id,status,external_reference")
        .eq("external_reference", payload.external_reference).maybeSingle();
      attempt = data;
    }
    if (!attempt) return NextResponse.json({ received: true, unmatched: true });

    const payoutStatus = eventName === "transfer.succeeded" ? "completed"
      : eventName === "transfer.flagged" ? "pending_review"
      : eventName === "transfer.queued" ? "queued" : "failed";
    if (attempt.status === "completed" && eventName !== "transfer.reversed") return NextResponse.json({ received: true, stale: true });
    if (["failed", "cancelled"].includes(attempt.status) && ["transfer.queued", "transfer.flagged"].includes(eventName)) return NextResponse.json({ received: true, stale: true });

    const transferReference = typeof payload.id === "string" ? payload.id : null;
    const settlementNote = eventName === "transfer.failed" ? (payload.failure_reason || "Modem Pay reported a failed vendor transfer.")
      : eventName === "transfer.reversed" ? "Modem Pay reversed the vendor transfer."
      : eventName === "transfer.cancelled" ? "Modem Pay cancelled the queued vendor transfer." : null;
    const settledAt = payoutStatus === "completed" ? (typeof payload.updatedAt === "string" ? payload.updatedAt : new Date().toISOString()) : null;
    const now = new Date().toISOString();

    const { error: attemptUpdateError } = await admin.from("vendor_payout_attempts").update({
      status: payoutStatus,
      provider_reference: transferReference,
      provider_payload: event,
      error_message: settlementNote,
      completed_at: settledAt,
      updated_at: now
    }).eq("id", attempt.id);
    if (attemptUpdateError) {
      console.error("[modempay] payout attempt webhook update failed", attemptUpdateError);
      return NextResponse.json({ error: "Transfer event could not be recorded." }, { status: 500 });
    }

    const { data: payout } = await admin.from("vendor_payouts")
      .select("id,order_id,status")
      .eq("id", attempt.payout_id).maybeSingle();
    if (!payout) return NextResponse.json({ received: true, unmatched: true });

    // A success or reversal is authoritative even if a later retry was already
    // queued; the exact attempt is retained for the audit trail.
    if (payoutStatus === "completed" || eventName === "transfer.reversed" || payout.status === "initiating" || payout.status === "failed") {
      const summaryStatus = eventName === "transfer.reversed" ? "failed" : payoutStatus;
      await admin.from("vendor_payouts").update({
        status: summaryStatus,
        provider_reference: transferReference,
        provider_payload: event,
        error_message: settlementNote,
        paid_at: settledAt,
        updated_at: now
      }).eq("id", payout.id);
    }

    if (payoutStatus === "completed" || ["transfer.failed", "transfer.reversed", "transfer.cancelled"].includes(eventName)) {
      const allocationUpdate = payoutStatus === "completed"
        ? { settlement_status: "reconciled", provider_settlement_reference: transferReference, settlement_note: null, settlement_at: settledAt }
        : { settlement_status: "exception", provider_settlement_reference: transferReference, settlement_note: settlementNote, settlement_at: null };
      const { error: allocationError } = await admin.from("payments").update(allocationUpdate)
        .eq("order_id", payout.order_id).eq("provider", "modem_pay").eq("status", "paid");
      if (allocationError) console.error("[modempay] automatic allocation reconciliation failed", allocationError);
    }
    return NextResponse.json({ received: true });
  }

  // Customer order payments are confirmed only by charge webhooks, never by the return URL.
  if (!["charge.succeeded", "charge.failed", "charge.cancelled", "charge.refunded"].includes(eventName)) {
    return NextResponse.json({ received: true, ignored: true });
  }
  if (!payload.payment_intent_id) return NextResponse.json({ received: true, ignored: true });

  const { data: payment } = await admin.from("payments")
    .select("id,order_id,amount,currency,status")
    .eq("provider", "modem_pay")
    .eq("provider_reference", payload.payment_intent_id)
    .maybeSingle();

  if (!payment) return NextResponse.json({ received: true, unmatched: true });

  const metadataOrderId = payload.metadata?.order_id;
  const amountMatches = Number(payload.amount) === Number(payment.amount);
  const currencyMatches = String(payload.currency || "").toUpperCase() === String(payment.currency || "GMD").toUpperCase();

  if ((metadataOrderId && metadataOrderId !== payment.order_id) || !amountMatches || !currencyMatches) {
    console.error("[modempay] webhook payment mismatch", {
      paymentId: payment.id,
      eventId: payload.id,
      metadataOrderId,
      amount: payload.amount,
      currency: payload.currency
    });
    return NextResponse.json({ received: true, mismatch: true });
  }

  if (eventName === "charge.succeeded") {
    if (payment.status !== "paid") {
      const now = new Date().toISOString();
      await admin.from("payments").update({ status: "paid", paid_at: now }).eq("id", payment.id);
      await admin.from("orders").update({ payment_status: "paid" }).eq("id", payment.order_id);
    }
    // Attempt the live vendor payout after verified payment.
    // The dispatcher checks spendable payout balance and the payout reservation protects retries.
    const { data: paidOrder } = await admin.from("orders").select("status").eq("id", payment.order_id).maybeSingle();
    if (paidOrder?.status !== "cancelled") {
      const payout = await dispatchVendorPayout(payment.order_id);
      if (["failed", "initiating", "reservation_failed", "wallet_not_configured", "not_configured"].includes(payout.status)) {
        console.error("[modempay] immediate vendor payout requires attention", { orderId: payment.order_id, status: payout.status, message: payout.message });
      }
    }
  } else if (eventName === "charge.failed" || eventName === "charge.cancelled") {
    if (payment.status === "pending") {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      await admin.from("orders").update({ payment_status: "failed" }).eq("id", payment.order_id);
    }
  } else if (eventName === "charge.refunded") {
    await admin.from("payments").update({ status: "refunded" }).eq("id", payment.id);
    await admin.from("orders").update({ payment_status: "refunded" }).eq("id", payment.order_id);
  }

  return NextResponse.json({ received: true });
}
