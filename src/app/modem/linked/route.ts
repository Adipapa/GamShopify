import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const accountId = url.searchParams.get("account_id");
  const linkId = url.searchParams.get("link_id");
  const base = env.NEXT_PUBLIC_APP_URL.startsWith("http://localhost") ? "https://reliable-squirrel-92a058.netlify.app" : env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", base));
  if (!state || !accountId || !linkId || !env.MODEMPAY_SECRET_KEY) return NextResponse.redirect(new URL("/dashboard/settings/payments?modem=not_linked", base));
  const verify = await fetch(env.MODEMPAY_API_BASE_URL + "/platforms/links/" + encodeURIComponent(linkId), {
    headers: { Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY }, cache: "no-store"
  });
  const verified = await verify.json().catch(() => ({}));
  const link = verified?.data ?? verified;
  if (!verify.ok || link?.account_id !== accountId || link?.status !== "active") {
    return NextResponse.redirect(new URL("/dashboard/settings/payments?modem=not_linked", base));
  }

  const { data: store } = await supabase.from("stores").select("id").eq("id", state).eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.redirect(new URL("/dashboard/settings/payments?modem=invalid", base));

  const admin = createAdminClient();
  const { error } = await admin.from("payment_connections").upsert({
    owner_id: user.id, store_id: store.id, provider: "modem_pay",
    provider_account_ref: accountId, status: "connected",
    metadata: { link_id: linkId, mode: "live", linked_via: "return_url" }
  }, { onConflict: "store_id,provider" });
  if (error) {
    console.error("[modempay] linked callback save failed", error);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", base));
  }
  return NextResponse.redirect(new URL("/dashboard/settings/payments?modem=connected", base));
}
