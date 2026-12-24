import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KEEP_SLUGS = ["autovybegambia", "grindandfocus"];
// Explicit safeguard for the administrator previously confirmed by the platform owner.
const PROTECTED_ADMIN_EMAILS = ["muhammedgaye15@gmail.com"];

export async function POST(request: Request) {
  const auth = await createClient();
  const { data: { user: actor } } = await auth.auth.getUser();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const actorEmail = actor.email?.toLowerCase() ?? "";
  if (!actorEmail || !platformAdminEmails.includes(actorEmail)) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as { confirmation?: string } | null;
  if (body?.confirmation !== "DELETE ALL OTHER STORES") {
    return NextResponse.json({ error: "Confirmation phrase did not match." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: keepStores, error: keepError } = await db.from("stores")
    .select("id,owner_id,slug,name").in("slug", KEEP_SLUGS);
  if (keepError) return NextResponse.json({ error: "Could not verify the two stores to retain." }, { status: 500 });
  if (!keepStores || keepStores.length !== 2 || !KEEP_SLUGS.every(slug => keepStores.some(s => s.slug === slug))) {
    return NextResponse.json({ error: "Both Auto Vybe Gambia and Grind & Focus must exist before cleanup." }, { status: 409 });
  }

  const { data: removeStores, error: storeError } = await db.from("stores")
    .select("id,owner_id,slug,name").not("slug", "in", "(autovybegambia,grindandfocus)");
  if (storeError) return NextResponse.json({ error: "Could not load stores for cleanup." }, { status: 500 });
  const storeRows = removeStores ?? [];
  if (storeRows.length === 0) return NextResponse.json({ ok: true, deletedStores: 0, deletedUsers: 0, protectedAccounts: 0 });

  const removeStoreIds = storeRows.map(s => s.id);
  const owners = [...new Set(storeRows.map(s => s.owner_id).filter(Boolean))];
  const keepOwners = new Set(keepStores.map(s => s.owner_id));
  const protectedEmails = new Set([...platformAdminEmails, ...PROTECTED_ADMIN_EMAILS, actorEmail].map(v => v.toLowerCase()));

  // Preflight: do not erase order/payment/payout history, or accounts with another retained store.
  const [orders, payments, payouts, sessions] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }).in("store_id", removeStoreIds),
    db.from("payments").select("id", { count: "exact", head: true }).in("store_id", removeStoreIds),
    db.from("vendor_payouts").select("id", { count: "exact", head: true }).in("order_id",
      (await db.from("orders").select("id").in("store_id", removeStoreIds)).data?.map(o => o.id) ?? ["00000000-0000-0000-0000-000000000000"]),
    db.from("checkout_sessions").select("id", { count: "exact", head: true }).in("store_id", removeStoreIds)
  ]);
  if (orders.error || payments.error || payouts.error || sessions.error) {
    return NextResponse.json({ error: "Preflight could not verify financial and checkout records. Nothing was deleted." }, { status: 500 });
  }
  if ((orders.count ?? 0) > 0 || (payments.count ?? 0) > 0 || (payouts.count ?? 0) > 0 || (sessions.count ?? 0) > 0) {
    return NextResponse.json({
      error: "Cleanup stopped: one or more stores have orders, payments, payouts, or checkout sessions. Nothing was deleted.",
      counts: { orders: orders.count ?? 0, payments: payments.count ?? 0, payouts: payouts.count ?? 0, checkoutSessions: sessions.count ?? 0 }
    }, { status: 409 });
  }

  const deletableOwners: string[] = [];
  let protectedAccounts = 0;
  for (const ownerId of owners) {
    if (keepOwners.has(ownerId) || ownerId === actor.id) { protectedAccounts++; continue; }
    const { data: accountResult, error: accountError } = await db.auth.admin.getUserById(ownerId);
    if (accountError || !accountResult.user) {
      return NextResponse.json({ error: "Could not verify every store owner account. Nothing was deleted." }, { status: 500 });
    }
    const email = accountResult.user.email?.toLowerCase() ?? "";
    if (protectedEmails.has(email)) { protectedAccounts++; continue; }
    const owned = storeRows.filter(s => s.owner_id === ownerId);
    if (owned.length === 0 || owned.some(s => !removeStoreIds.includes(s.id))) continue;
    deletableOwners.push(ownerId);
  }

  // Delete stores first; their dependent catalog, customer, delivery and store-operational rows cascade.
  const { error: deleteStoresError } = await db.from("stores").delete().in("id", removeStoreIds);
  if (deleteStoresError) {
    return NextResponse.json({ error: "Store deletion failed. No user accounts were deleted." }, { status: 500 });
  }

  const ownerTables = [
    "ai_generations", "categories", "checkout_sessions", "customers", "delivery_zones",
    "merchant_notifications", "merchant_push_subscriptions", "order_complaints",
    "order_status_history", "orders", "payment_connections", "payments", "products",
    "store_verifications", "store_versions"
  ];
  let deletedUsers = 0;
  const failedUsers: string[] = [];
  for (const ownerId of deletableOwners) {
    // Preserve platform audit logs and financial ledgers; delete account-owned subscription/profile records.
    const { data: subs } = await db.from("subscriptions").select("id").eq("owner_id", ownerId);
    const subIds = (subs ?? []).map(s => s.id);
    if (subIds.length) {
      const { error } = await db.from("subscription_invoices").delete().in("subscription_id", subIds);
      if (error) { failedUsers.push(ownerId); continue; }
      const { error: subError } = await db.from("subscriptions").delete().eq("owner_id", ownerId);
      if (subError) { failedUsers.push(ownerId); continue; }
    }
    for (const table of ownerTables) {
      const { error } = await db.from(table).delete().eq("owner_id", ownerId);
      if (error) { failedUsers.push(ownerId); break; }
    }
    if (failedUsers.includes(ownerId)) continue;
    const { error: merchantError } = await db.from("merchants").delete().eq("owner_id", ownerId);
    if (merchantError) { failedUsers.push(ownerId); continue; }
    const { error: authDeleteError } = await db.auth.admin.deleteUser(ownerId);
    if (authDeleteError) { failedUsers.push(ownerId); continue; }
    deletedUsers++;
  }

  await db.from("audit_logs").insert({
    actor_id: actor.id, action: "admin.bulk_store_cleanup",
    target_type: "stores", target_id: null,
    details: {
      retained_slugs: KEEP_SLUGS, deleted_store_count: storeRows.length,
      deleted_user_count: deletedUsers, protected_account_count: protectedAccounts,
      failed_account_count: failedUsers.length
    }
  });

  return NextResponse.json({
    ok: failedUsers.length === 0,
    deletedStores: storeRows.length,
    deletedUsers,
    protectedAccounts,
    failedAccounts: failedUsers.length,
    message: failedUsers.length
      ? "Stores were removed, but some account deletions need administrator follow-up."
      : "Only Auto Vybe Gambia and Grind & Focus remain."
  }, { status: failedUsers.length ? 207 : 200 });
}
