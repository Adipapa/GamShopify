import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const [expiredTrials, pastDue, cancelled, expiredOrders] = await Promise.all([
    admin.from("subscriptions").update({ status: "expired" }).eq("status", "trialing").lte("trial_ends_at", now).select("id"),
    admin.from("subscriptions").update({ status: "past_due", past_due_since: now }).eq("status", "active").eq("cancel_at_period_end", false).lte("current_period_end", now).select("id"),
    admin.from("subscriptions").update({ status: "cancelled", cancelled_at: now, cancel_at_period_end: false }).eq("status", "active").eq("cancel_at_period_end", true).lte("current_period_end", now).select("id"),
    admin.rpc("expire_unpaid_order_reservations")
  ]);
  const errors = [expiredTrials.error, pastDue.error, cancelled.error, expiredOrders.error].filter(Boolean);
  if (errors.length) return NextResponse.json({ error: "Lifecycle reconciliation failed", details: errors.map(e => e?.message) }, { status: 500 });
  return NextResponse.json({
    expiredTrials: expiredTrials.data?.length ?? 0,
    markedPastDue: pastDue.data?.length ?? 0,
    cancellationsCompleted: cancelled.data?.length ?? 0,
    expiredUnpaidOrders: expiredOrders.data ?? 0
  });
}