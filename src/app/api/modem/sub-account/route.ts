import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

const ALLOWED_NETWORKS = new Set(["1001", "1002"]);
const SECURITY_HOLD_HOURS = 48;

export async function POST(request: Request) {
  const expectedOrigin = new URL(env.NEXT_PUBLIC_APP_URL).origin;
  const origin = request.headers.get("origin");
  if (!origin || origin !== expectedOrigin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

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
  const { data: existing, error: readError } = await admin.from("payment_connections")
    .select("id,status,metadata")
    .eq("store_id", store.id).eq("owner_id", user.id).eq("provider", "modem_pay").maybeSingle();
  if (readError) {
    console.error("[modempay] could not read existing payout destination", readError);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", env.NEXT_PUBLIC_APP_URL), 303);
  }

  const previous = (existing?.metadata ?? {}) as Record<string, unknown>;
  const oldNumber = typeof previous.payout_account_number === "string" ? previous.payout_account_number : "";
  const oldNetwork = typeof previous.settlement_network_code === "string" ? previous.settlement_network_code : "";
  const changed = oldNumber !== accountNumber || oldNetwork !== network;
  // Apply the security hold only when an already-configured Wave wallet is replaced
  // with a different Wave number. First-time setup and network changes are immediate.
  const waveToWaveNumberChange = !!oldNumber && oldNetwork === "1001" && network === "1001" && oldNumber !== accountNumber;
  const now = new Date();
  const availableAt = waveToWaveNumberChange
    ? new Date(now.getTime() + SECURITY_HOLD_HOURS * 60 * 60 * 1000)
    : now;
  const metadata = {
    ...previous,
    payout_method: "mobile_money",
    settlement_code: network,
    settlement_network_code: network,
    payout_account_number: accountNumber,
    account_last4: accountNumber.slice(-4),
    payout_beneficiary_name: store.name,
    vendora_commission_bps: 750,
    payout_available_at: availableAt.toISOString(),
    payout_change_pending: waveToWaveNumberChange,
    ...(changed ? {
      previous_payout_account_number: oldNumber || null,
      previous_settlement_network_code: oldNetwork || null,
      previous_payout_beneficiary_name: typeof previous.payout_beneficiary_name === "string" ? previous.payout_beneficiary_name : null,
      payout_destination_changed_at: now.toISOString(),
    } : {})
  };

  const { error } = await admin.from("payment_connections").upsert({
    owner_id: user.id,
    store_id: store.id,
    provider: "modem_pay",
    provider_account_ref: null,
    status: "connected",
    metadata
  }, { onConflict: "store_id,provider" });

  if (error) {
    console.error("[modempay] vendor payout details save failed", error);
    return NextResponse.redirect(new URL("/dashboard/settings/payments?error=save_failed", env.NEXT_PUBLIC_APP_URL), 303);
  }

  if (changed) {
    const { error: auditError } = await admin.from("payout_destination_audit").insert({
      owner_id: user.id,
      store_id: store.id,
      changed_by: user.id,
      old_network: oldNetwork || null,
      old_account_last4: oldNumber ? oldNumber.slice(-4) : null,
      new_network: network,
      new_account_last4: accountNumber.slice(-4),
      changed_at: now.toISOString(),
      available_at: availableAt.toISOString(),
      change_source: "vendor_settings"
    });
    if (auditError) {
      console.error("[modempay] payout destination audit insert failed; reverting settings", auditError);
      if (existing?.id) {
        await admin.from("payment_connections").update({
          status: existing.status,
          metadata: previous
        }).eq("id", existing.id);
      } else {
        await admin.from("payment_connections").delete()
          .eq("store_id", store.id).eq("owner_id", user.id).eq("provider", "modem_pay");
      }
      return NextResponse.redirect(new URL("/dashboard/settings/payments?error=audit_failed", env.NEXT_PUBLIC_APP_URL), 303);
    }
  }

  const target = new URL("/dashboard/settings/payments", env.NEXT_PUBLIC_APP_URL);
  target.searchParams.set("modem", waveToWaveNumberChange ? "security_hold" : "saved");
  return NextResponse.redirect(target, 303);
}
