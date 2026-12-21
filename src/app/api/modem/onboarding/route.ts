import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", env.NEXT_PUBLIC_APP_URL), 303);
  if (!env.MODEMPAY_SECRET_KEY) return NextResponse.redirect(new URL("/dashboard/settings/payments?error=not_configured", env.NEXT_PUBLIC_APP_URL), 303);

  const { data: store } = await supabase.from("stores")
    .select("id,name,contact_email,contact_phone,category")
    .eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.redirect(new URL("/dashboard/setup", env.NEXT_PUBLIC_APP_URL), 303);

  // Vendora platform commission: 1.75% (175 basis points).
  // Modem Pay collects and credits this fee automatically when each payment succeeds.
  const feeTerms: Record<string, unknown> = { type: "percent", bps: 175 };
  const base = env.NEXT_PUBLIC_APP_URL.startsWith("http://localhost") ? "https://reliable-squirrel-92a058.netlify.app" : env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const response = await fetch(env.MODEMPAY_API_BASE_URL + "/platforms/onboarding-links", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      prefill: { business_name: store.name, email: store.contact_email || user.email, phone: store.contact_phone || undefined, category: "retail" },
      requested_scopes: ["account:read", "payments:write", "payments:read"],
      fee_terms: feeTerms,
      return_url: base + "/modem/linked",
      refresh_url: base + "/dashboard/settings/payments?modem=retry",
      state: store.id
    }),
    cache: "no-store"
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.url) {
    console.error("[modempay] onboarding link failed", response.status, result);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=link_failed", base), 303);
  }

  const admin = createAdminClient();
  const { error } = await admin.from("payment_connections").upsert({
    owner_id: user.id, store_id: store.id, provider: "modem_pay", status: "pending",
    metadata: { onboarding_link_id: result.id, mode: result.mode || "test", fee_terms: feeTerms }
  }, { onConflict: "store_id,provider" });
  if (error) {
    console.error("[modempay] connection record failed", error);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", base), 303);
  }
  return NextResponse.redirect(result.url, 303);
}
