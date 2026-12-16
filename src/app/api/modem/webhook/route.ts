import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-modem-signature") || "";
  if (!env.MODEMPAY_PLATFORM_WEBHOOK_SECRET || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 400 });
  const expected = createHmac("sha512", env.MODEMPAY_PLATFORM_WEBHOOK_SECRET).update(raw).digest("hex");
  const a = Buffer.from(signature, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: "Invalid signature." }, { status: 400 });

  const event = JSON.parse(raw) as { id?: string; type?: string; data?: Record<string, unknown> };
  const data = event.data || {};
  const admin = createAdminClient();

  if (event.type === "platform.link.created" && typeof data.state === "string" && typeof data.account_id === "string") {
    const storeId = data.state;
    const { data: store } = await admin.from("stores").select("id,owner_id").eq("id", storeId).maybeSingle();
    if (store) {
      await admin.from("payment_connections").upsert({
        owner_id: store.owner_id, store_id: store.id, provider: "modem_pay",
        provider_account_ref: data.account_id, status: "connected",
        metadata: { link_id: data.link_id, mode: data.mode, scopes: data.scopes }
      }, { onConflict: "store_id,provider" });
    }
  }

  if ((event.type === "payment_intent.succeeded" || event.type === "payment_intent.failed") && typeof data.payment_intent_id === "string") {
    const paid = event.type === "payment_intent.succeeded";
    const { data: payment } = await admin.from("payments").select("id,order_id").eq("provider", "modem_pay").eq("provider_reference", data.payment_intent_id).maybeSingle();
    if (payment) {
      await admin.from("payments").update({ status: paid ? "paid" : "failed", paid_at: paid ? new Date().toISOString() : null }).eq("id", payment.id);
      await admin.from("orders").update({ payment_status: paid ? "paid" : "failed" }).eq("id", payment.order_id);
    }
  }
  return NextResponse.json({ received: true });
}
