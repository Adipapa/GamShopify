import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("expire_unpaid_order_reservations");
  if (error) return NextResponse.json({ error: "Order reservation lifecycle failed" }, { status: 500 });
  return NextResponse.json({ expiredUnpaidOrders: data ?? 0 });
}
