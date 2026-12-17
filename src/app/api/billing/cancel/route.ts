import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const admin = createAdminClient();
  const { data: subscription } = await admin.from("subscriptions")
    .select("id,status,current_period_end").eq("owner_id", user.id).maybeSingle();
  if (!subscription) return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
  if (subscription.status === "trialing") {
    const { error } = await admin.from("subscriptions").update({
      status: "cancelled", cancelled_at: new Date().toISOString(), cancel_at_period_end: false
    }).eq("id", subscription.id);
    if (error) return NextResponse.json({ error: "Could not cancel subscription." }, { status: 500 });
    return NextResponse.json({ message: "Your trial has been cancelled." });
  }
  if (subscription.status !== "active") return NextResponse.json({ error: "Only active or trial subscriptions can be cancelled." }, { status: 400 });
  const { error } = await admin.from("subscriptions").update({ cancel_at_period_end: true }).eq("id", subscription.id);
  if (error) return NextResponse.json({ error: "Could not schedule cancellation." }, { status: 500 });
  return NextResponse.json({ message: "Cancellation scheduled for the end of your paid period." });
}
