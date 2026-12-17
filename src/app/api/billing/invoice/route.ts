import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!env.MODEMPAY_SECRET_KEY) return NextResponse.json({ error: "Subscription checkout is not configured yet. Contact Vendora support." }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  const planCode = typeof body.planCode === "string" ? body.planCode : "";
  const admin = createAdminClient();
  const [{ data: plan }, { data: subscription }] = await Promise.all([
    admin.from("subscription_plans").select("code,name,monthly_price,currency").eq("code", planCode).eq("is_active", true).maybeSingle(),
    admin.from("subscriptions").select("id,status,plan_code,trial_ends_at,current_period_end").eq("owner_id", user.id).maybeSingle()
  ]);
  if (!plan) return NextResponse.json({ error: "That plan is not available." }, { status: 400 });
  if (!subscription) return NextResponse.json({ error: "No subscription record was found for this account." }, { status: 404 });

  const { data: pending } = await admin.from("subscription_invoices")
    .select("id,payment_link,provider_invoice_id,invoice_number")
    .eq("owner_id", user.id).eq("plan_code", plan.code).in("status", ["not_paid", "overdue"])
    .not("payment_link", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (pending?.payment_link) return NextResponse.json({ paymentLink: pending.payment_link, invoiceNumber: pending.invoice_number, reused: true });

  const now = new Date();
  const due = new Date(now.getTime() + 3 * 86400000).toISOString().slice(0, 10);
  const invoiceNumber = "VD-SUB-" + now.toISOString().slice(0,10).replaceAll("-","") + "-" + crypto.randomUUID().slice(0,8).toUpperCase();
  const trialConversion = subscription.status === "trialing";
  const { data: invoice, error: insertError } = await admin.from("subscription_invoices").insert({
    owner_id: user.id, subscription_id: subscription.id, plan_code: plan.code,
    amount: plan.monthly_price, currency: plan.currency, status: "draft",
    invoice_number: invoiceNumber, due_date: due, trial_conversion: trialConversion
  }).select("id").single();
  if (insertError || !invoice) return NextResponse.json({ error: "Could not prepare your subscription invoice." }, { status: 500 });

  try {
    const response = await fetch(env.MODEMPAY_API_BASE_URL + "/invoices", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ data: {
        amount: Number(plan.monthly_price),
        customer_email: user.email,
        customer_name: typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : (user.email ?? "Vendora merchant"),
        due_date: due,
        invoice_number: invoiceNumber,
        notes: "Vendora " + plan.name + " monthly subscription",
        callback_url: env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "") + "/api/webhooks/modempay/subscriptions"
      } })
    });
    const result = await response.json().catch(() => ({})) as { data?: { id?: string; payment_link?: string }; id?: string; payment_link?: string; error?: { message?: string } };
    const providerId = result.data?.id ?? result.id;
    const paymentLink = result.data?.payment_link ?? result.payment_link;
    if (!response.ok || !providerId || !paymentLink) throw new Error(result.error?.message ?? "Modem Pay did not return a valid invoice and payment link.");
    await admin.from("subscription_invoices").update({
      status: "not_paid", provider_invoice_id: providerId, payment_link: paymentLink,
      provider_payload: result
    }).eq("id", invoice.id);
    return NextResponse.json({ paymentLink, invoiceNumber, reused: false });
  } catch (error) {
    await admin.from("subscription_invoices").update({ status: "failed", provider_payload: { error: error instanceof Error ? error.message : "Invoice creation failed" } }).eq("id", invoice.id);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create a Modem Pay invoice." }, { status: 502 });
  }
}
