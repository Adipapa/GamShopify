import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

const schema = z.object({ orderId: z.string().uuid(), trackingToken: z.string().regex(/^[a-f0-9]{64}$/i) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid order." }, { status: 400 });
  if (!env.MODEMPAY_SECRET_KEY) return NextResponse.json({ error: "Vendora's Modem Pay secret key is not configured. Please try again later." }, { status: 503 });
  // Modem Pay's server-side payment API requires a secret key (sk_live_ or sk_test_).
  // A public key (pk_...) must never be sent from this server route.
  if (!/^sk_(live|test)_/.test(env.MODEMPAY_SECRET_KEY.trim())) {
    console.error("[modempay] MODEMPAY_SECRET_KEY has an invalid key type; expected sk_live_ or sk_test_.");
    return NextResponse.json({ error: "Vendora's Modem Pay configuration is using a public key instead of a secret key. The store's order is saved, but payment cannot start yet. Please try again later." }, { status: 503 });
  }

  const admin = createAdminClient();
  const { data: order } = await admin.from("orders")
    .select("id,owner_id,store_id,order_number,customer_name,customer_phone,subtotal,delivery_fee,online_transaction_fee,commission_payer,total,currency,payment_status")
    .eq("id", parsed.data.orderId).eq("tracking_token", parsed.data.trackingToken).maybeSingle();

  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.payment_status === "paid") return NextResponse.json({ error: "This order is already paid." }, { status: 409 });

  const { data: store } = await admin.from("stores").select("slug").eq("id", order.store_id).maybeSingle();
  if (!store?.slug) return NextResponse.json({ error: "The store could not be found for this order." }, { status: 404 });
  const appUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  const returnUrl = `${appUrl}/shop/${encodeURIComponent(store.slug)}/order/${encodeURIComponent(order.order_number)}?key=${encodeURIComponent(parsed.data.trackingToken)}&payment=return`;
  const cancelUrl = `${appUrl}/shop/${encodeURIComponent(store.slug)}/order/${encodeURIComponent(order.order_number)}?key=${encodeURIComponent(parsed.data.trackingToken)}&payment=cancelled`;

  const { data: connection } = await admin.from("payment_connections")
    .select("status,metadata")
    .eq("store_id", order.store_id).eq("owner_id", order.owner_id).eq("provider", "modem_pay").maybeSingle();
  const payoutDetails = (connection?.metadata ?? {}) as Record<string, unknown>;
  if (connection?.status !== "connected" || typeof payoutDetails.payout_account_number !== "string" || !payoutDetails.payout_account_number || typeof payoutDetails.settlement_network_code !== "string") {
    return NextResponse.json({ error: "This store has not configured its vendor payout wallet yet. Please contact the store." }, { status: 409 });
  }
  const payoutAvailableAt = typeof payoutDetails.payout_available_at === "string" ? Date.parse(payoutDetails.payout_available_at) : 0;
  if (Number.isFinite(payoutAvailableAt) && payoutAvailableAt > Date.now()) {
    return NextResponse.json({ error: "This store's payout wallet was recently changed and is under a 48-hour security hold. Please try again later." }, { status: 409 });
  }

  const { data: existingPayment } = await admin.from("payments")
    .select("provider_reference,payment_link,status")
    .eq("order_id", order.id).eq("provider", "modem_pay").eq("status", "pending").maybeSingle();

  if (existingPayment?.payment_link) {
    return NextResponse.json({ ok: true, paymentUrl: existingPayment.payment_link, paymentIntentId: existingPayment.provider_reference });
  }
  if (Number(order.online_transaction_fee || 0) <= 0) {
    return NextResponse.json({ error: "Online payment was not enabled when this order was placed. Please contact the store to arrange payment or place a new order." }, { status: 409 });
  }

  const response = await fetch(env.MODEMPAY_API_BASE_URL + "/payments", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ data: {
      amount: Number(order.total),
      currency: order.currency || "GMD",
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      return_url: returnUrl,
      cancel_url: cancelUrl,
      metadata: { order_id: order.id, order_number: order.order_number, store_id: order.store_id, online_transaction_fee: Number(order.online_transaction_fee || 0), vendora_commission_bps: 750 },
      from_sdk: false
    } }),
    cache: "no-store"
  });

  const result = await response.json().catch(() => ({}));
  const intent = result?.data ?? result;
  if (!response.ok || !intent?.payment_intent_id || !intent?.payment_link) {
    console.error("[modempay] payment intent creation failed", response.status, {status: result?.status, message: result?.message, error: result?.error});
    return NextResponse.json({ error: result?.message || "Could not start the Modem Pay payment. Your order is saved; please try again or contact the store." }, { status: 502 });
  }

  const { error } = await admin.from("payments").insert({
    owner_id: order.owner_id,
    store_id: order.store_id,
    order_id: order.id,
    provider: "modem_pay",
    provider_reference: intent.payment_intent_id,
    payment_link: intent.payment_link,
    amount: order.total,
    currency: order.currency || "GMD",
    status: "pending",
    platform_fee_bps: 750,
    platform_fee_amount: Number(order.online_transaction_fee || 0),
    vendora_net_commission_amount: Number(order.online_transaction_fee || 0),
    merchant_net_amount: Number(order.subtotal || 0) - (order.commission_payer === "vendor" ? Number(order.online_transaction_fee || 0) : 0) + Number(order.delivery_fee || 0)
  });

  if (error) {
    console.error("[modempay] payment record failed", error);
    return NextResponse.json({ error: "Payment was created but could not be linked to the order. Contact the store before paying again." }, { status: 500 });
  }

  await admin.from("orders").update({ payment_status: "pending" }).eq("id", order.id);
  return NextResponse.json({ ok: true, paymentUrl: intent.payment_link, paymentIntentId: intent.payment_intent_id });
}
