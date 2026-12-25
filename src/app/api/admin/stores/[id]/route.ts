import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";

const schema = z.object({
  action: z.enum(["publish", "suspend", "restore"]),
  reason: z.string().trim().max(500).default("")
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
    return NextResponse.json({ error: "Invalid store ID." }, { status: 400 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid store action." }, { status: 400 });
  if (parsed.data.action === "suspend" && !parsed.data.reason) {
    return NextResponse.json({ error: "A reason is required to suspend a store." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: store, error: lookupError } = await db.from("stores")
    .select("id,owner_id,name,slug,status").eq("id", id).maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Could not load store." }, { status: 500 });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  if (parsed.data.action === "publish") {
    if (store.status === "suspended") return NextResponse.json({ error: "Restore the store before publishing it." }, { status: 409 });
    if (store.status === "published") return NextResponse.json({ ok: true, status: "published" });
    const { error: updateError } = await db.from("stores").update({ status: "published", published_at: new Date().toISOString() }).eq("id", id);
    if (updateError) return NextResponse.json({ error: "Could not publish store." }, { status: 500 });
    const { error: auditError } = await db.from("audit_logs").insert({ actor_id: actor.id, store_id: store.id, action: "admin.store.published", target_type: "store", target_id: store.id, details: { store_name: store.name, previous_status: store.status } });
    if (auditError) { await db.from("stores").update({ status: store.status, published_at: null }).eq("id", id); return NextResponse.json({ error: "Audit record failed; store status was rolled back." }, { status: 500 }); }
    return NextResponse.json({ ok: true, status: "published" });
  }

  if (parsed.data.action === "suspend") {
    if (store.status === "suspended") return NextResponse.json({ ok: true, status: "suspended" });
    const { error: updateError } = await db.from("stores").update({ status: "suspended" }).eq("id", id);
    if (updateError) return NextResponse.json({ error: "Could not suspend store." }, { status: 500 });
    const { error: auditError } = await db.from("audit_logs").insert({
      actor_id: actor.id, store_id: store.id, action: "admin.store.suspended",
      target_type: "store", target_id: store.id,
      details: { store_name: store.name, previous_status: store.status, reason: parsed.data.reason }
    });
    if (auditError) {
      await db.from("stores").update({ status: store.status }).eq("id", id);
      return NextResponse.json({ error: "Audit record failed; store status was rolled back." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, status: "suspended" });
  }

  if (store.status !== "suspended") return NextResponse.json({ error: "This store is not suspended." }, { status: 409 });
  const { data: suspension } = await db.from("audit_logs")
    .select("details").eq("store_id", id).eq("action", "admin.store.suspended")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  const details = suspension?.details && typeof suspension.details === "object" ? suspension.details as Record<string, unknown> : {};
  const previousStatus = details.previous_status === "published" ? "published" : "draft";
  const { error: updateError } = await db.from("stores").update({ status: previousStatus }).eq("id", id);
  if (updateError) return NextResponse.json({ error: "Could not restore store." }, { status: 500 });
  const { error: auditError } = await db.from("audit_logs").insert({
    actor_id: actor.id, store_id: store.id, action: "admin.store.restored",
    target_type: "store", target_id: store.id,
    details: { store_name: store.name, restored_status: previousStatus, reason: parsed.data.reason || null }
  });
  if (auditError) {
    await db.from("stores").update({ status: "suspended" }).eq("id", id);
    return NextResponse.json({ error: "Audit record failed; store status was rolled back." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status: previousStatus });
}
