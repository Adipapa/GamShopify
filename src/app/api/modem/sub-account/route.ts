import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

const ALLOWED_NETWORKS = new Set(["1001", "1002"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", env.NEXT_PUBLIC_APP_URL), 303);
  if (!env.MODEMPAY_SECRET_KEY) return NextResponse.redirect(new URL("/dashboard/settings/payments?error=not_configured", env.NEXT_PUBLIC_APP_URL), 303);
  const form = await request.formData().catch(() => null);
  const network = String(form?.get("settlement_code") ?? "").trim();
  const accountNumber = String(form?.get("account_number") ?? "").replace(/\s+/g, "");
  if (!ALLOWED_NETWORKS.has(network) || !/^[2-9][0-9]{6,8}$/.test(accountNumber)) {
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=invalid", env.NEXT_PUBLIC_APP_URL), 303);
  }
  const { data: store } = await supabase.from("stores").select("id,name").eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.redirect(new URL("/dashboard/settings/payments?error=store", env.NEXT_PUBLIC_APP_URL), 303);
  const admin = createAdminClient();
  const { error } = await admin.from("payment_connections").upsert({
    owner_id: user.id,
    store_id: store.id,
    provider: "modem_pay",
    provider_account_ref: null,
    status: "connected",
    metadata: {
      payout_method: "mobile_money",
      settlement_code: network,
      settlement_network_code: network,
      payout_account_number: accountNumber,
      account_last4: accountNumber.slice(-4),
      payout_beneficiary_name: store.name,
      vendora_commission_bps: 175
    }
  }, { onConflict: "store_id,provider" });
  if (error) {
    console.error("[modempay] vendor payout details save failed", error);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", env.NEXT_PUBLIC_APP_URL), 303);
  }
  return NextResponse.redirect(new URL("/dashboard/settings/payments?modem=saved", env.NEXT_PUBLIC_APP_URL), 303);
}
