import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";
import { dispatchVendorPayout } from "@/lib/modempay/vendor-payout";

const schema = z.object({ orderId: z.string().uuid() });

export async function POST(request: Request) {
  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!user.email || !platformAdminEmails.includes(user.email.toLowerCase())) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid order reference." }, { status: 400 });

  const db = createAdminClient();
  const { data: payout, error } = await db.from("vendor_payouts")
    .select("id,order_id,status,amount,currency")
    .eq("order_id", parsed.data.orderId).maybeSingle();
  if (error || !payout) return NextResponse.json({ error: "Vendor payout record not found." }, { status: 404 });
  if (!["failed", "initiating"].includes(payout.status)) {
    return NextResponse.json({ error: "Only a confirmed failed payout or an inconclusive initiating attempt can be resumed. Pending transfers must be reconciled first.", status: payout.status }, { status: 409 });
  }

  const result = await dispatchVendorPayout(payout.order_id);
  await db.from("audit_logs").insert({
    actor_id: user.id,
    action: "admin.vendor_payout.retry_requested",
    target_type: "vendor_payout",
    target_id: payout.id,
    details: { order_id: payout.order_id, previous_status: payout.status, result_status: result.status }
  });

  if (["reservation_failed", "record_failed", "order_not_found", "not_eligible"].includes(result.status)) {
    return NextResponse.json({ error: result.message || "Payout retry could not be reserved.", status: result.status }, { status: 409 });
  }
  return NextResponse.json({ ok: true, status: result.status, message: result.message || null });
}
