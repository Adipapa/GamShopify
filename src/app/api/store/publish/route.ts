import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ storeId: z.string().uuid() });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid store." }, { status: 400 });

  const { data: store } = await supabase.from("stores")
    .select("id,slug,name,status,setup_completed_at,category,delivery_enabled,pickup_enabled,contact_email,contact_phone,business_address,theme")
    .eq("id", parsed.data.storeId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  if (store.status === "suspended") return NextResponse.json({ error: "This store has been suspended by Vendora. Contact support to request restoration." }, { status: 403 });
  if (!store.setup_completed_at) return NextResponse.json({ error: "Complete your guided store setup before publishing." }, { status: 400 });
  const currentTheme = store.theme && typeof store.theme === "object" ? store.theme as Record<string, unknown> : {};
  const selectedTemplate = typeof currentTheme.template === "string" && currentTheme.template ? currentTheme.template : "electric";
  const selectedTheme = { ...currentTheme, template: selectedTemplate };
  if (!["modern", "minimal", "classic", "bold", "impact", "clean-commerce", "lifestyle", "electric"].includes(selectedTemplate)) {
    return NextResponse.json({ error: "Choose a valid store template before publishing." }, { status: 400 });
  }
  if (!store.name?.trim() || !store.slug?.trim() || !store.category?.trim()) {
    return NextResponse.json({ error: "Complete your store name and web address before publishing." }, { status: 400 });
  }

  if (!store.delivery_enabled && !store.pickup_enabled) return NextResponse.json({ error: "Enable delivery or customer pickup before publishing." }, { status: 400 });
  if (!store.contact_email && !store.contact_phone) return NextResponse.json({ error: "Add a customer contact method before publishing." }, { status: 400 });
  if (store.delivery_enabled && !store.business_address) return NextResponse.json({ error: "Add a delivery or dispatch address before publishing." }, { status: 400 });
  if (store.delivery_enabled) {
    const { count: deliveryZoneCount } = await supabase.from("delivery_zones").select("*", { count: "exact", head: true }).eq("store_id", store.id).eq("owner_id", user.id).eq("is_active", true);
    if (!deliveryZoneCount) return NextResponse.json({ error: "Add at least one active delivery area and delivery charge before publishing." }, { status: 400 });
  }
  const { count: productCount } = await supabase.from("products").select("*", { count: "exact", head: true }).eq("owner_id", user.id).eq("is_active", true);
  if (!productCount || productCount < 1) return NextResponse.json({ error: "Add at least one active product before publishing." }, { status: 400 });

  if (store.status !== "published") {
    const { error } = await supabase.from("stores")
      .update({ status: "pending_review", onboarding_step: "completed", theme: selectedTheme })
      .eq("id", store.id)
      .eq("owner_id", user.id);
    if (error) return NextResponse.json({ error: "Could not submit your store for review." }, { status: 500 });
  } else {
    const { error } = await supabase.from("stores").update({ onboarding_step: "completed", theme: selectedTheme }).eq("id", store.id).eq("owner_id", user.id);
    if (error) return NextResponse.json({ error: "Could not save your store changes." }, { status: 500 });
  }

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "vendora.gm";
  return NextResponse.json({ ok: true, status: store.status === "published" ? "published" : "pending_review", message: store.status === "published" ? "Your published store has been updated." : "Your store has been submitted for admin review. It will become public after approval.", url: store.status === "published" ? `https://${rootDomain}/shop/${store.slug}` : null });
}
