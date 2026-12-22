import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { dispatchVendorPayout } from "@/lib/modempay/vendor-payout";

type ModemWebhook = {
  event?: string;
  payload?: {
    id?: string;
    payment_intent_id?: string;
    amount?: number | string;
    currency?: string;
    status?: string;
    paid_date?: string;
    test_mode?: boolean;
    metadata?: Record<string, unknown>;
    external_reference?: string;
    transfer_reference?: string;
    [key: string]: unknown;
  };
};

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-modem-signature") || "";
  const secret = env.MODEMPAY_WEBHOOK_SECRET;

  if (!secret || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 400 });

  const expected = createHmac("sha512", secret).update(raw).digest("hex");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: ModemWebhook;
  try {
    event = JSON.parse(raw) as ModemWebhook;
  } catch {
    return NextResponse.json({ error: "Invalid event payload." }, { status: 400 });
  }

  const payload = event.payload;
  if (!payload || !event.event) return NextResponse.json({ received: true, ignored: true });

  const admin = createAdminClient();

  // Keep Vendora subscription billing working through the same account-level webhook.
  if (event.event === "paymentrequest.success" || event.event === "invoice.overdue") {
    if (!payload.id) return NextResponse.json({ received: true, ignored: true });
    const { data: invoice } = await admin.from("subscription_invoices")
      .select("id,subscription_id,plan_code,status,trial_conversion,period_start,period_end")
      .eq("provider_invoice_id", payload.id).maybeSingle();

    if (!invoice) return NextResponse.json({ received: true, unmatched: true });

    if (event.event === "invoice.overdue") {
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

  // Vendor payout lifecycle events are reconciled independently from order payments.
  if (["transfer.succeeded", "transfer.failed", "transfer.reversed", "transfer.flagged", "transfer.queued", "transfer.cancelled"].includes(event.event)) {
    const transferId = payload.id;
    if (!transferId && !payload.external_reference) return NextResponse.json({ received: true, ignored: true });
    let payoutQuery = admin.from("vendor_payouts").select("id,order_id,status");
    if (transferId) payoutQuery = payoutQuery.eq("provider_reference", transferId);
    else payoutQuery = payoutQuery.eq("idempotency_key", payload.external_reference!);
    const { data: payout } = await payoutQuery.maybeSingle();
    if (!payout) return NextResponse.json({ received: true, unmatched: true });
    const payoutStatus = event.event === "transfer.succeeded" ? "completed"
      : event.event === "transfer.flagged" ? "pending_review"
      : event.event === "transfer.queued" ? "queued" : "failed";
    if (payout.status === "completed" && event.event !== "transfer.reversed") return NextResponse.json({ received: true, stale: true });
    if (["failed", "cancelled"].includes(payout.status) && ["transfer.queued", "transfer.flagged"].includes(event.event)) return NextResponse.json({ received: true, stale: true });
    await admin.from("vendor_payouts").update({
      status: payoutStatus,
      provider_payload: event,
      error_message: event.event === "transfer.failed" ? "Modem Pay reported a failed payout." : event.event === "transfer.reversed" ? "The payout was reversed by the provider." : event.event === "transfer.cancelled" ? "The queued payout was cancelled." : null,
      paid_at: payoutStatus === "completed" ? (typeof payload.updatedAt === "string" ? payload.updatedAt : new Date().toISOString()) : null,
      updated_at: new Date().toISOString()
    }).eq("id", payout.id);
    return NextResponse.json({ received: true });
  }

  // Customer order payments are confirmed only by charge webhooks, never by the return URL.
  if (!["charge.succeeded", "charge.failed", "charge.cancelled", "charge.refunded"].includes(event.event)) {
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

  if (event.event === "charge.succeeded") {
    if (payment.status !== "paid") {
      const now = new Date().toISOString();
      await admin.from("payments").update({ status: "paid", paid_at: now }).eq("id", payment.id);
      await admin.from("orders").update({ payment_status: "paid" }).eq("id", payment.order_id);
      const { data: paidOrder } = await admin.from("orders").select("status").eq("id", payment.order_id).maybeSingle();
      if (paidOrder?.status === "completed") await dispatchVendorPayout(payment.order_id);
    }
  } else if (event.event === "charge.failed" || event.event === "charge.cancelled") {
    if (payment.status === "pending") {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      await admin.from("orders").update({ payment_status: "failed" }).eq("id", payment.order_id);
    }
  } else if (event.event === "charge.refunded") {
    await admin.from("payments").update({ status: "refunded" }).eq("id", payment.id);
    await admin.from("orders").update({ payment_status: "refunded" }).eq("id", payment.order_id);
  }

  return NextResponse.json({ received: true });
}
