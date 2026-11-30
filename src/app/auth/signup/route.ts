import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { slugify } from "@/lib/utils";

type SessionCookie = { name: string; value: string; options?: Record<string, unknown> };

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

    stage = "initialize_admin_client";
    const admin = createAdminClient();

    stage = "create_auth_user";
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name }
    });

    if (error || !data.user) {
      console.error("[auth/signup] Supabase user creation rejected", {
        message: error?.message ?? "No user returned",
        status: error?.status ?? null,
        code: error?.code ?? null
      });
      return NextResponse.redirect(new URL("/signup?error=signup", request.url), 303);
    }

    const userId = data.user.id;
    const slug = (slugify(name) || "my-shop") + "-" + userId.slice(0, 6);

    stage = "create_merchant";
    const { error: merchantError } = await admin.from("merchants").insert({
      owner_id: userId,
      business_name: name,
      country_code: "GM"
    });

    if (merchantError) {
      console.error("[auth/signup] Merchant insert failed", {
        message: merchantError.message, code: merchantError.code,
        details: merchantError.details, hint: merchantError.hint
      });
      return NextResponse.redirect(new URL("/signup?error=profile", request.url), 303);
    }

    stage = "create_store";
    const { error: storeError } = await admin.from("stores").insert({
      owner_id: userId,
      name: name + "'s Store",
      slug,
      status: "draft",
      currency: "GMD",
      onboarding_step: "store_details"
    });

    if (storeError) {
      console.error("[auth/signup] Store insert failed", {
        message: storeError.message, code: storeError.code,
        details: storeError.details, hint: storeError.hint
      });
      return NextResponse.redirect(new URL("/signup?error=store", request.url), 303);
    }

    stage = "create_trial_subscription";
    const { error: subscriptionError } = await admin.from("subscriptions").upsert({
      owner_id: userId,
      plan_code: "starter",
      status: "trialing",
      trial_started_at: new Date().toISOString(),
      trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString()
    }, { onConflict: "owner_id" });

    if (subscriptionError) {
      console.error("[auth/signup] Trial subscription setup failed", {
        message: subscriptionError.message, code: subscriptionError.code,
        details: subscriptionError.details, hint: subscriptionError.hint
      });
    }

    // Capture Supabase's session cookies and attach them to the redirect response.
    // This ensures middleware sees the newly created user on the first setup request.
    stage = "establish_user_session";
    if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      throw new Error("Supabase public URL or anon key is not configured.");
    }
    const cookieStore = await cookies();
    let sessionCookies: SessionCookie[] = [];
    const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet: SessionCookie[]) => { sessionCookies = cookiesToSet; }
      }
    });

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      console.error("[auth/signup] Account created but session could not be established", {
        message: signInError.message, code: signInError.code ?? null
      });
      return NextResponse.redirect(new URL("/signup?error=session", request.url), 303);
    }

    const response = NextResponse.redirect(new URL("/dashboard/setup", request.url), 303);
    sessionCookies.forEach(({ name: cookieName, value, options }) => {
      response.cookies.set(cookieName, value, options as never);
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const errorName = error instanceof Error ? error.name : "UnknownError";
    console.error("[auth/signup] Unexpected setup exception", { stage, errorName, message });
    return NextResponse.redirect(new URL(
      `/signup?error=setup&stage=${encodeURIComponent(stage)}`,
      request.url
    ), 303);
  }
}
