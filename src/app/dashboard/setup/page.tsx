export const dynamic = "force-dynamic";

import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { MerchantOnboardingWizard } from "@/components/merchant-onboarding-wizard";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const params = await searchParams;
  const requestedStep = params.step === undefined ? undefined : Number(params.step);
  const initialStep = Number.isInteger(requestedStep) && requestedStep! >= 0 && requestedStep! <= 6 ? requestedStep : undefined;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const storeLookup = await supabase.from("stores")
    .select("id,name,slug,description,category,contact_email,contact_phone,business_address,delivery_enabled,pickup_enabled,return_policy,terms,logo_url,theme,setup_step,setup_completed_at")
    .eq("owner_id", user.id).maybeSingle();
  let { data: store } = storeLookup;
  if (storeLookup.error) console.error("[onboarding] Store lookup failed", {
    code: storeLookup.error.code, message: storeLookup.error.message, details: storeLookup.error.details, hint: storeLookup.error.hint
  });

  if (!store) {
    const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "My";
    const slug = (slugify(fullName) || "my-shop") + "-" + user.id.slice(0, 6);
    const { data: created, error } = await supabase.from("stores").insert({
      owner_id: user.id, name: fullName + "'s Store", slug, currency: "GMD", status: "draft", setup_step: 0,
      theme: { template: "electric", primaryColor: "#000000", accentColor: "#000000", backgroundColor: "#FFFFFF", fontStyle: "display" }
    }).select("id,name,slug,description,category,contact_email,contact_phone,business_address,delivery_enabled,pickup_enabled,return_policy,terms,logo_url,theme,setup_step,setup_completed_at").single();
    if (error || !created) {
      console.error("[onboarding] Store creation failed", {
        code: error?.code, message: error?.message, details: error?.details, hint: error?.hint, userId: user.id
      });
      throw new Error("Could not prepare your store. Please refresh and try again.");
    }
    store = created;
  }

  if (store.setup_completed_at) redirect("/dashboard");

  let { data: merchant } = await supabase.from("merchants")
    .select("business_name,phone").eq("owner_id", user.id).maybeSingle();
  if (!merchant) {
    const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "My Business";
    const { data: createdMerchant } = await supabase.from("merchants")
      .insert({ owner_id: user.id, business_name: fullName, country_code: "GM" })
      .select("business_name,phone").single();
    merchant = createdMerchant;
  }

  let { data: deliveryZones } = await supabase.from("delivery_zones")
    .select("id,name,charge,is_active").eq("store_id", store.id).eq("owner_id", user.id).order("name");

  // New stores inherit the Gambian location catalogue only; no other store settings or prices.
  if (!deliveryZones?.length) {
    const { data: catalogueStore } = await supabase.from("stores")
      .select("id").eq("slug", "autovybegambia").maybeSingle();
    if (catalogueStore && catalogueStore.id !== store.id) {
      const { data: catalogueZones } = await supabase.from("delivery_zones")
        .select("name").eq("store_id", catalogueStore.id).order("name");
      if (catalogueZones?.length) {
        await supabase.from("delivery_zones").insert(catalogueZones.map(zone => ({
          owner_id: user.id, store_id: store.id, name: zone.name, charge: 0, is_active: false
        })));
        const refreshed = await supabase.from("delivery_zones")
          .select("id,name,charge,is_active").eq("store_id", store.id).eq("owner_id", user.id).order("name");
        deliveryZones = refreshed.data ?? [];
      }
    }
  }

  const { count: productCount } = await supabase.from("products")
    .select("*", { count: "exact", head: true }).eq("owner_id", user.id);

  return <main className="min-h-screen bg-[#fffdf9]">
    <header className="border-b border-[#e8edf6] bg-white/95">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
        <Link href="/" aria-label="Vendora home" className="inline-flex items-center"><Image src="/images/vendorlogo.png" alt="Vendora" width={180} height={102} priority className="h-12 w-auto object-contain"/></Link>
        <span className="text-xs font-semibold text-[#68758d]">{user.email}</span>
      </div>
    </header>
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 sm:py-12">
      <MerchantOnboardingWizard store={store} merchant={merchant} initialProductCount={productCount ?? 0} initialStep={initialStep} initialDeliveryZones={deliveryZones ?? []}/>
    </div>
  </main>;
}
