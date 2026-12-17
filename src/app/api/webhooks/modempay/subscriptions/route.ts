import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

type ModemEvent = { event?: string; payload?: { id?: string; status?: string; paid_date?: string; [key: string]: unknown } };

export async function POST(request: Request) {
  if (!env.MODEMPAY_PLATFORM_WEBHOOK_SECRET) return NextResponse.json({ error: "Webhook is not configured" }, { status: 503 });
  const raw = await request.text();
  const signature = request.headers.get("x-modem-signature") ?? "";
  const expected = createHmac("sha512", env.MODEMPAY_PLATFORM_WEBHOOK_SECRET).update(raw).digest("hex");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: ModemEvent;
  try { event = JSON.parse(raw) as ModemEvent; }
  catch { return NextResponse.json({ error: "Invalid event payload" }, { status: 400 }); }

  const providerInvoiceId = event.payload?.id;
  if (!providerInvoiceId) return NextResponse.json({ received: true, ignored: true });
  if (!["paymentrequest.success", "invoice.overdue"].includes(event.event ?? "")) return NextResponse.json({ received: true, ignored: true });

  const admin = createAdminClient();
  const { data: invoice } = await admin.from("subscription_invoices")
    .select("id,subscription_id,plan_code,status,trial_conversion,period_start,period_end")
    .eq("provider_invoice_id", providerInvoiceId).maybeSingle();
  if (!invoice) return NextResponse.json({ received: true, unmatched: true });

  if (event.event === "invoice.overdue") {
    if (invoice.status !== "paid") await admin.from("subscription_invoices").update({ status: "overdue", provider_payload: event }).eq("id", invoice.id).neq("status", "paid");
    return NextResponse.json({ received: true });
  }

  const paidAt = typeof event.payload?.paid_date === "string" ? event.payload.paid_date : new Date().toISOString();
  const { data: changed } = await admin.from("subscription_invoices").update({
    status: "paid", paid_at: paidAt, provider_payload: event
  }).eq("id", invoice.id).neq("status", "paid").select("id").maybeSingle();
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
      plan_code: invoice.plan_code, status: "active",
      current_period_start: periodStart.toISOString(), current_period_end: periodEnd.toISOString(),
      trial_converted_at: invoice.trial_conversion ? paidAt : undefined,
      past_due_since: null, cancelled_at: null, cancel_at_period_end: false, updated_at: now.toISOString()
    }).eq("id", subscription.id);
  }
  return NextResponse.json({ received: true });
}
