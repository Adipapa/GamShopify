import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";

const schema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(300).default("")
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await createClient();
  const { data: { user: actor } } = await auth.auth.getUser();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!actor.email || !platformAdminEmails.includes(actor.email.toLowerCase())) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid moderation request." }, { status: 400 });
  if (!parsed.data.isActive && !parsed.data.reason) {
    return NextResponse.json({ error: "A reason is required when hiding a listing." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: product, error: lookupError } = await db.from("products")
    .select("id,store_id,name,is_active").eq("id", id).maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Could not load product listing." }, { status: 500 });
  if (!product) return NextResponse.json({ error: "Product listing not found." }, { status: 404 });

  const { error: updateError } = await db.from("products").update({ is_active: parsed.data.isActive }).eq("id", id);
  if (updateError) return NextResponse.json({ error: "Could not update product listing." }, { status: 500 });

  const { error: auditError } = await db.from("audit_logs").insert({
    actor_id: actor.id,
    store_id: product.store_id,
    action: parsed.data.isActive ? "admin.product.restored" : "admin.product.hidden",
    target_type: "product",
    target_id: product.id,
    details: { product_name: product.name, reason: parsed.data.reason || null }
  });
  if (auditError) {
    await db.from("products").update({ is_active: product.is_active }).eq("id", id);
    return NextResponse.json({ error: "The audit record could not be saved, so the listing change was rolled back." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, isActive: parsed.data.isActive });
}
