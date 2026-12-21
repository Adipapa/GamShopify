import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

type ModemWebhook = {
  event?: string;
  payload?: {
    id?: string;
    payment_intent_id?: string;
    amount?: number | string;
    currency?: string;
    status?: string;
    test_mode?: boolean;
    metadata?: Record<string, unknown>;
  };
};

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-modem-signature") || "";
  const secret = env.MODEMPAY_PLATFORM_WEBHOOK_SECRET;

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
  if (!payload?.payment_intent_id || !event.event) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const admin = createAdminClient();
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
