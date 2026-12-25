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
    const allowedPaymentMethods = new Set(["modem_pay", "cash_on_delivery", "cash_on_pickup"]);
    const preferredPaymentMethods = form.getAll("preferredPaymentMethods").map(value => String(value)).filter(value => allowedPaymentMethods.has(value));
    if (!name || !email || password.length < 10) {
      return NextResponse.redirect(new URL("/signup?error=invalid", request.url), 303);
    }

    stage = "initialize_admin_client";
    const admin = createAdminClient();
    stage = "create_auth_user";
    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name: name }
    });
    if (error || !data.user) {
      console.error("[auth/signup] Supabase user creation rejected", {
        message: error?.message ?? "No user returned", status: error?.status ?? null, code: error?.code ?? null
      });
      const code = String(error?.code || "").toLowerCase();
      const message = String(error?.message || "").toLowerCase();
      const reason = code.includes("already") || code.includes("exists") || message.includes("already registered") || message.includes("already been registered")
        ? "email_exists"
        : code.includes("invalid_email") || message.includes("invalid email")
          ? "invalid_email"
          : code.includes("weak_password") || (message.includes("password") && message.includes("weak"))
            ? "weak_password"
            : code.includes("rate_limit") || code.includes("too_many") || error?.status === 429
              ? "rate_limited"
              : code.includes("signup_disabled") || message.includes("signups not allowed")
                ? "signup_disabled"
                : "";
      return NextResponse.redirect(new URL("/signup?error=signup" + (reason ? "&reason=" + reason : ""), request.url), 303);
    }

    const userId = data.user.id;
    const slug = (slugify(name) || "my-shop") + "-" + userId.slice(0, 6);
    stage = "create_merchant";
    const { error: merchantError } = await admin.from("merchants").insert({
      owner_id: userId, business_name: name, country_code: "GM"
    });
    if (merchantError) {
      console.error("[auth/signup] Merchant insert failed", { message: merchantError.message, code: merchantError.code, details: merchantError.details });
      return NextResponse.redirect(new URL("/signup?error=profile", request.url), 303);
    }

    stage = "create_store";
    const { error: storeError } = await admin.from("stores").insert({
      owner_id: userId, name: name + "'s Store", slug, status: "draft", currency: "GMD",
      setup_step: 0, onboarding_step: "store_details", preferred_payment_methods: [...new Set(preferredPaymentMethods)],
      theme: { template: "electric", primaryColor: "#3513A6", accentColor: "#FF6B35", backgroundColor: "#F7F3FF", fontStyle: "display" }
    });
    if (storeError) {
      console.error("[auth/signup] Store insert failed", { message: storeError.message, code: storeError.code, details: storeError.details });
      return NextResponse.redirect(new URL("/signup?error=store", request.url), 303);
    }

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
      console.error("[auth/signup] Account created but session could not be established", { message: signInError.message, code: signInError.code ?? null });
      return NextResponse.redirect(new URL("/signup?error=session", request.url), 303);
    }
    const response = NextResponse.redirect(new URL("/dashboard/setup", request.url), 303);
    sessionCookies.forEach(({ name: cookieName, value, options }) => response.cookies.set(cookieName, value, options as never));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const errorName = error instanceof Error ? error.name : "UnknownError";
    console.error("[auth/signup] Unexpected setup exception", { stage, errorName, message });
    return NextResponse.redirect(new URL(`/signup?error=setup&stage=${encodeURIComponent(stage)}`, request.url), 303);
  }
}
