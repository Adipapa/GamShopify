import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || !email || password.length < 10) return NextResponse.redirect(new URL("/signup?error=invalid", request.url));
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
    if (error || !data.user) return NextResponse.redirect(new URL("/signup?error=signup", request.url));
    const admin = createAdminClient();
    const slug = (slugify(name) || "my-shop") + "-" + data.user.id.slice(0, 6);
    const { error: merchantError } = await admin.from("merchants").insert({ owner_id: data.user.id, business_name: name, country_code: "GM" });
    if (merchantError) return NextResponse.redirect(new URL("/signup?error=profile", request.url));
    const { error: storeError } = await admin.from("stores").insert({ owner_id: data.user.id, name: name + "'s Store", slug, status: "draft", currency: "GMD" });
    if (storeError) return NextResponse.redirect(new URL("/signup?error=store", request.url));
    await admin.from("subscriptions").upsert({ owner_id: data.user.id, plan_code: "starter", status: "trialing", trial_started_at: new Date().toISOString(), trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString() }, { onConflict: "owner_id" });
    return NextResponse.redirect(new URL(data.session ? "/dashboard" : "/login?message=check-email", request.url));
  } catch { return NextResponse.redirect(new URL("/signup?error=setup", request.url)); }
}