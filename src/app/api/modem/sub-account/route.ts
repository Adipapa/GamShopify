import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

const ALLOWED_SETTLEMENT_CODES = new Set(["wave", "afrimoney"]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", env.NEXT_PUBLIC_APP_URL), 303);
  if (!env.MODEMPAY_SECRET_KEY) {
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=not_configured", env.NEXT_PUBLIC_APP_URL), 303);
  }

  const form = await request.formData().catch(() => null);
  const settlementCode = String(form?.get("settlement_code") ?? "").trim().toLowerCase();
  const accountNumber = String(form?.get("account_number") ?? "").replace(/\s+/g, "");
  if (!ALLOWED_SETTLEMENT_CODES.has(settlementCode) || !/^[0-9]{6,15}$/.test(accountNumber)) {
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=invalid", env.NEXT_PUBLIC_APP_URL), 303);
  }

  const { data: store } = await supabase.from("stores")
    .select("id,name").eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.redirect(new URL("/dashboard/settings/payments?error=store", env.NEXT_PUBLIC_APP_URL), 303);

  const admin = createAdminClient();
  const { data: existing } = await admin.from("payment_connections")
    .select("id,provider_account_ref,status,metadata")
    .eq("store_id", store.id).eq("owner_id", user.id).eq("provider", "modem_pay").maybeSingle();

  const existingMetadata = (existing?.metadata ?? {}) as Record<string, unknown>;
  const isOurSubAccount = existingMetadata.split_account === true && !!existing?.provider_account_ref;
  const payload = {
    business_name: store.name.slice(0, 120),
    percentage: 98.25,
    settlement_code: settlementCode,
    account_number: accountNumber
  };

  let subAccountId: string | undefined;
  let apiResult: any = {};
  let response: Response;

  if (isOurSubAccount) {
    response = await fetch(env.MODEMPAY_API_BASE_URL + "/sub-accounts/" + encodeURIComponent(existing!.provider_account_ref!), {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      cache: "no-store"
    });
    apiResult = await response.json().catch(() => ({}));
    const account = apiResult?.data ?? apiResult;
    if (response.ok && (account?.id || existing?.provider_account_ref)) {
      subAccountId = existing!.provider_account_ref!;
    }
  } else {
    response = await fetch(env.MODEMPAY_API_BASE_URL + "/sub-accounts", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.MODEMPAY_SECRET_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      cache: "no-store"
    });
    apiResult = await response.json().catch(() => ({}));
    const account = apiResult?.data ?? apiResult;
    if (response.ok && typeof account?.id === "string") subAccountId = account.id;
  }

  if (!response.ok || !subAccountId) {
    console.error("[modempay] vendor sub-account setup failed", response.status, apiResult);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", env.NEXT_PUBLIC_APP_URL), 303);
  }

  const { error } = await admin.from("payment_connections").upsert({
    owner_id: user.id,
    store_id: store.id,
    provider: "modem_pay",
    provider_account_ref: subAccountId,
    status: "connected",
    metadata: {
      split_account: true,
      settlement_code: settlementCode,
      account_last4: accountNumber.slice(-4),
      vendor_share_percentage: 98.25,
      vendora_commission_percentage: 1.75
    }
  }, { onConflict: "store_id,provider" });

  if (error) {
    console.error("[modempay] vendor sub-account save failed", error);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", env.NEXT_PUBLIC_APP_URL), 303);
  }

  return NextResponse.redirect(new URL("/dashboard/settings/payments?modem=saved", env.NEXT_PUBLIC_APP_URL), 303);
}
