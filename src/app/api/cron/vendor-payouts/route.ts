import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dispatchVendorPayout } from "@/lib/modempay/vendor-payout";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: queued, error } = await admin.from("vendor_payouts")
    .select("order_id")
    .eq("status", "awaiting_balance")
    .order("created_at", { ascending: true })
    .limit(50);
  if (error) {
    console.error("[vendor-payout-cron] Could not load queued payouts", error);
    return NextResponse.json({ error: "Could not load queued vendor payouts." }, { status: 500 });
  }

  const results: Array<{ orderId: string; status: string }> = [];
  // Sequential dispatch avoids several queued orders spending the same balance snapshot.
  for (const item of queued ?? []) {
    const result = await dispatchVendorPayout(item.order_id);
    results.push({ orderId: item.order_id, status: result.status });
  }

  return NextResponse.json({ checked: results.length, results });
}
