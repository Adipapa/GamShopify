import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

const PRICE = 250;
const CURRENCY = "GMD";
const ADMIN_STORE_OWNER_ID = "e7b02a80-bfc1-4957-9e65-6b9a2fce1bbe";
const ADMIN_STORE_ID = "43478420-75c1-46bd-b65d-1dc713251a3c";
const PAID_TEMPLATES = ["impact", "clean-commerce", "lifestyle", "atelier"] as const;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to purchase a template." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const storeId = typeof body?.storeId === "string" ? body.storeId : "";
  const templateId = body?.templateId;
  if (!/^[0-9a-f-]{36}$/i.test(storeId) || !PAID_TEMPLATES.includes(templateId)) {
    return NextResponse.json({ error: "Choose a valid store and premium template." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: store } = await admin.from("stores").select("id,name,slug,owner_id,currency,contact_phone")
    .eq("id", storeId).eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  const isAdminStore = user.id === ADMIN_STORE_OWNER_ID && store.id === ADMIN_STORE_ID;
  if (isAdminStore) return NextResponse.json({ ok: true, unlocked: true, templateId });

  if (!env.MODEMPAY_SECRET_KEY || !/^sk_(live|test)_/.test(env.MODEMPAY_SECRET_KEY.trim())) {
    return NextResponse.json({ error: "Template payments are temporarily unavailable." }, { status: 503 });
  }

  const { data: existing } = await admin.from("store_template_purchases")
    .select("id,status,payment_link,provider_reference,amount,currency")
    .eq("store_id", storeId).eq("template_id", templateId).maybeSingle();
  if (existing?.status === "paid") return NextResponse.json({ error: "This template is already unlocked." }, { status: 409 });
  if (existing?.status === "pending" && existing.payment_link) {
    return NextResponse.json({ ok: true, paymentUrl: existing.payment_link, reused: true });
  }

  const currency = String(store.currency || CURRENCY).toUpperCase();
  if (currency !== CURRENCY) return NextResponse.json({ error: "Premium templates are currently priced in GMD." }, { status: 409 });

  const { data: purchase, error: purchaseError } = await admin.from("store_template_purchases").upsert({
    store_id: storeId, owner_id: user.id, template_id: templateId, amount: PRICE,
    currency: CURRENCY, status: "pending", provider: "modem_pay",
    provider_reference: null, payment_link: null, updated_at: new Date().toISOString()
  }, { onConflict: "store_id,template_id" }).select("id").single();
  if (purchaseError || !purchase) {
    console.error("[template-purchase] could not create purchase", purchaseError);
    return NextResponse.json({ error: "Could not prepare the template purchase." }, { status: 500 });
  }

  const appUrl = env.NEXT_PUBLIC_APP_URL.replace(/\\/+$/, "");
  const returnUrl = appUrl + "/dashboard/appearance?template-payment=return";
  const response = await fetch(env.MODEMPAY_API_BASE_URL + "/payments", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ data: {
      amount: PRICE, currency: CURRENCY, customer_name: store.name,
      customer_phone: store.contact_phone || user.phone || user.user_metadata?.phone_number,
      return_url: returnUrl, cancel_url: returnUrl,
      external_reference: "VT-" + purchase.id,
      metadata: { template_purchase_id: purchase.id, store_id: store.id, template_id: templateId, purchase_type: "store_template" },
      from_sdk: false
    } }),
    cache: "no-store"
  });
  const result = await response.json().catch(() => ({}));
  const intent = result?.data ?? result;
  if (!response.ok || !intent?.payment_intent_id || !intent?.payment_link) {
    await admin.from("store_template_purchases").update({ status: "failed", provider_payload: result, updated_at: new Date().toISOString() }).eq("id", purchase.id);
    console.error("[template-purchase] Modem Pay checkout creation failed", response.status, result?.message);
    return NextResponse.json({ error: result?.message || "Modem Pay could not start the template payment." }, { status: 502 });
  }
  const { error: updateError } = await admin.from("store_template_purchases").update({
    provider_reference: intent.payment_intent_id, payment_link: intent.payment_link,
    provider_payload: result, updated_at: new Date().toISOString()
  }).eq("id", purchase.id);
  if (updateError) return NextResponse.json({ error: "Payment link could not be linked. Contact support before paying." }, { status: 500 });
  return NextResponse.json({ ok: true, paymentUrl: intent.payment_link }, { status: 201 });
}
