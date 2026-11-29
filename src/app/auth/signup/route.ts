import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  let stage = "read_form";

  try {
    const form = await request.formData();
    const name = String(form.get("name") ?? "").trim().slice(0, 100);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    if (!name || !email || password.length < 10) {
      return NextResponse.redirect(new URL("/signup?error=invalid", request.url), 303);
    }

    stage = "initialize_auth_client";
    const supabase = await createClient();

    stage = "create_auth_user";
    const emailRedirectTo = new URL("/auth/callback?next=%2Fdashboard", request.url).toString();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo
      }
    });

    if (error || !data.user) {
      console.error("[auth/signup] Supabase signUp rejected", {
        message: error?.message ?? "No user returned",
        status: error?.status ?? null,
        code: error?.code ?? null
      });
      return NextResponse.redirect(new URL("/signup?error=signup", request.url), 303);
    }

    stage = "initialize_admin_client";
    const admin = createAdminClient();
    const slug = (slugify(name) || "my-shop") + "-" + data.user.id.slice(0, 6);

    stage = "create_merchant";
    const { error: merchantError } = await admin.from("merchants").insert({
      owner_id: data.user.id,
      business_name: name,
      country_code: "GM"
    });

    if (merchantError) {
      console.error("[auth/signup] Merchant insert failed", {
        message: merchantError.message,
        code: merchantError.code,
        details: merchantError.details,
        hint: merchantError.hint
      });
      return NextResponse.redirect(new URL("/signup?error=profile", request.url), 303);
    }

    stage = "create_store";
    const { error: storeError } = await admin.from("stores").insert({
      owner_id: data.user.id,
      name: name + "'s Store",
      slug,
      status: "draft",
      currency: "GMD"
    });

    if (storeError) {
      console.error("[auth/signup] Store insert failed", {
        message: storeError.message,
        code: storeError.code,
        details: storeError.details,
        hint: storeError.hint
      });
      return NextResponse.redirect(new URL("/signup?error=store", request.url), 303);
    }

    stage = "create_trial_subscription";
    const { error: subscriptionError } = await admin.from("subscriptions").upsert({
      owner_id: data.user.id,
      plan_code: "starter",
      status: "trialing",
      trial_started_at: new Date().toISOString(),
      trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString()
    }, { onConflict: "owner_id" });

    if (subscriptionError) {
      console.error("[auth/signup] Trial subscription setup failed", {
        message: subscriptionError.message,
        code: subscriptionError.code,
        details: subscriptionError.details,
        hint: subscriptionError.hint
      });
    }

    return NextResponse.redirect(new URL(
      data.session ? "/dashboard" : "/login?message=check-email",
      request.url
    ), 303);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const errorName = error instanceof Error ? error.name : "UnknownError";
    console.error("[auth/signup] Unexpected setup exception", {
      stage,
      errorName,
      message
    });
    return NextResponse.redirect(new URL(
      `/signup?error=setup&stage=${encodeURIComponent(stage)}`,
      request.url
    ), 303);
  }
}
