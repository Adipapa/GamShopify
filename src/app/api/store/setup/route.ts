import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).min(3).max(48).optional(),
  description: z.string().max(500).optional(),
  category: z.string().max(80).optional(),
  contactEmail: z.string().trim().email().max(254).or(z.literal("")).optional(),
  contactPhone: z.string().trim().max(40).optional(),
  businessAddress: z.string().trim().max(500).optional(),
  deliveryEnabled: z.boolean().optional(),
  pickupEnabled: z.boolean().optional(),
  returnPolicy: z.string().max(3000).optional(),
  terms: z.string().max(3000).optional(),
  step: z.number().int().min(0).max(7).optional(),
  complete: z.boolean().optional()
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your store details and try again." }, { status: 400 });
  const input = parsed.data;

  const { data: store } = await supabase.from("stores")
    .select("id,name,slug,status,category,contact_email,contact_phone,business_address,delivery_enabled,pickup_enabled")
    .eq("owner_id", user.id).maybeSingle();
  if (store?.status === "suspended") return NextResponse.json({ error: "This store is suspended. Contact Vendora support to request restoration." }, { status: 403 });
  if (!store && (!input.name || !input.slug)) {
    return NextResponse.json({ error: "Add your store name and address first." }, { status: 400 });
  }

  const name = input.name ?? store?.name ?? "";
  const category = input.category ?? store?.category ?? "";
  const contactEmail = input.contactEmail ?? store?.contact_email ?? "";
  const contactPhone = input.contactPhone ?? store?.contact_phone ?? "";
  const deliveryEnabled = input.deliveryEnabled ?? store?.delivery_enabled ?? false;
  const pickupEnabled = input.pickupEnabled ?? store?.pickup_enabled ?? false;
  const businessAddress = input.businessAddress ?? store?.business_address ?? "";

  if (input.complete) {
    const { count: productCount } = await supabase.from("products")
      .select("*", { count: "exact", head: true }).eq("owner_id", user.id);
    if (!name.trim() || !category.trim()) return NextResponse.json({ error: "Complete your store name and category." }, { status: 400 });
    if (!productCount || productCount < 1) return NextResponse.json({ error: "Add at least one product before completing setup." }, { status: 400 });
    if (!deliveryEnabled && !pickupEnabled) return NextResponse.json({ error: "Enable delivery or customer pickup." }, { status: 400 });
    if (!contactEmail.trim() && !contactPhone.trim()) return NextResponse.json({ error: "Add a customer email address or phone number." }, { status: 400 });
    if (deliveryEnabled && !businessAddress.trim()) return NextResponse.json({ error: "Add your business or dispatch address for delivery." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.slug !== undefined) updates.slug = input.slug;
  if (input.description !== undefined) updates.description = input.description;
  if (input.category !== undefined) updates.category = input.category;
  if (input.contactEmail !== undefined) updates.contact_email = input.contactEmail || null;
  if (input.contactPhone !== undefined) updates.contact_phone = input.contactPhone || null;
  if (input.businessAddress !== undefined) updates.business_address = input.businessAddress || null;
  if (input.deliveryEnabled !== undefined) updates.delivery_enabled = input.deliveryEnabled;
  if (input.pickupEnabled !== undefined) updates.pickup_enabled = input.pickupEnabled;
  if (input.returnPolicy !== undefined) updates.return_policy = input.returnPolicy || null;
  if (input.terms !== undefined) updates.terms = input.terms || null;
  if (input.step !== undefined) updates.setup_step = input.step;
  if (input.complete) {
    updates.setup_step = 7;
    updates.setup_completed_at = new Date().toISOString();
    updates.onboarding_step = "template_selection";
  }

  const result = store
    ? await supabase.from("stores").update(updates).eq("id", store.id).eq("owner_id", user.id)
    : await supabase.from("stores").insert({
        owner_id: user.id, name, slug: input.slug!, currency: "GMD", status: "draft", ...updates
      });

  if (result.error) {
    return NextResponse.json({
      error: result.error.code === "23505" ? "That store address is already taken." : "Could not save your store details."
    }, { status: 400 });
  }

  if (input.name) {
    const { error: merchantError } = await supabase.from("merchants")
      .update({ business_name: input.name }).eq("owner_id", user.id);
    if (merchantError) return NextResponse.json({ error: "Store saved, but the business profile could not be updated." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, setupStep: input.complete ? 7 : input.step ?? 0 });
}
