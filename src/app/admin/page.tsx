export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";
import { AdminUserManagement } from "@/components/admin-user-management";

const dateTime = (value?: string | null) => value
  ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "—";
const money = (value?: number | string | null, currency = "GMD") => value === null || value === undefined
  ? "—"
  : new Intl.NumberFormat("en-GM", { style: "currency", currency }).format(Number(value));
const shortId = (value?: string | null) => value ? value.slice(0, 8) : "—";
const statusClass = (status?: string | null) => {
  if (["published", "active", "paid", "completed", "connected"].includes(status ?? "")) return "bg-emerald-50 text-emerald-700";
  if (["pending", "trialing", "processing", "ready", "past_due"].includes(status ?? "")) return "bg-amber-50 text-amber-700";
  if (["suspended", "cancelled", "failed", "refunded", "expired"].includes(status ?? "")) return "bg-rose-50 text-rose-700";
  return "bg-slate-100 text-slate-600";
};
function Status({ value }: { value?: string | null }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(value)}`}>{(value ?? "unknown").replaceAll("_", " ")}</span>;
}
function SectionTitle({ eyebrow, title, count }: { eyebrow: string; title: string; count?: number | null }) {
  return <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">{eyebrow}</p><h2 className="mt-1 text-xl font-black">{title}</h2></div>{count !== undefined && <span className="text-sm text-slate-500">{count ?? "—"} total</span>}</div>;
}
function Empty({ children }: { children: string }) { return <p className="px-4 py-8 text-center text-sm text-slate-500">{children}</p>; }
function Table({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">{children}</table></div>;
}

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!user.email || !platformAdminEmails.includes(user.email.toLowerCase())) redirect("/dashboard");

  const admin = createAdminClient();
  const [
    merchantsCount, storesCount, publishedCount, ordersCount, pendingOrdersCount,
    productsCount, customersCount, subscriptionsCount, activeSubscriptionsCount,
    paymentsCount, paidPaymentsCount, generationsCount,
    merchantsResult, storesResult, ordersResult, subscriptionsResult, paymentsResult, generationsResult,
    usersResult
  ] = await Promise.all([
    admin.from("merchants").select("*", { count: "exact", head: true }),
    admin.from("stores").select("*", { count: "exact", head: true }),
    admin.from("stores").select("*", { count: "exact", head: true }).eq("status", "published"),
    admin.from("orders").select("*", { count: "exact", head: true }),
    admin.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("products").select("*", { count: "exact", head: true }),
    admin.from("customers").select("*", { count: "exact", head: true }),
    admin.from("subscriptions").select("*", { count: "exact", head: true }),
    admin.from("subscriptions").select("*", { count: "exact", head: true }).in("status", ["active", "trialing"]),
    admin.from("payments").select("*", { count: "exact", head: true }),
    admin.from("payments").select("*", { count: "exact", head: true }).eq("status", "paid"),
    admin.from("ai_generations").select("*", { count: "exact", head: true }),
    admin.from("merchants").select("id,owner_id,business_name,phone,country_code,created_at").order("created_at", { ascending: false }).limit(1000),
    admin.from("stores").select("id,owner_id,name,slug,status,currency,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("orders").select("id,owner_id,store_id,order_number,customer_name,total,currency,status,payment_status,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("subscriptions").select("id,owner_id,plan_code,status,trial_ends_at,current_period_end,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("payments").select("id,owner_id,store_id,order_id,amount,currency,status,provider,provider_reference,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("ai_generations").select("id,owner_id,store_id,status,prompt,created_at").order("created_at", { ascending: false }).limit(8),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  ]);

  const userEmails = new Map<string, string>((usersResult.data?.users ?? []).map(account => [account.id, account.email ?? "No email"] as const));
  const merchantEmail = (ownerId: string) => userEmails.get(ownerId) ?? shortId(ownerId);
  const merchantByOwner = new Map((merchantsResult.data ?? []).map(merchant => [merchant.owner_id, merchant] as const));
  const adminUsers = (usersResult.data?.users ?? []).map(account => {
    const merchant = merchantByOwner.get(account.id);
    return {
      id: account.id,
      email: account.email ?? "",
      fullName: typeof account.user_metadata?.full_name === "string" ? account.user_metadata.full_name : "",
      businessName: merchant?.business_name ?? "",
      phone: merchant?.phone ?? "",
      emailConfirmedAt: account.email_confirmed_at ?? null,
      bannedUntil: account.banned_until ?? null,
      createdAt: account.created_at
    };
  });

  const errors = [merchantsResult.error, storesResult.error, ordersResult.error, subscriptionsResult.error, paymentsResult.error, generationsResult.error].filter(Boolean);
  const cards = [
    { label: "Merchants", value: merchantsCount.count, note: "Registered business profiles", icon: "M" },
    { label: "Stores", value: storesCount.count, note: `${publishedCount.count ?? 0} published`, icon: "S" },
    { label: "Orders", value: ordersCount.count, note: `${pendingOrdersCount.count ?? 0} awaiting action`, icon: "O" },
    { label: "Products", value: productsCount.count, note: "Across all merchant stores", icon: "P" },
    { label: "Customers", value: customersCount.count, note: "Store customer records", icon: "C" },
    { label: "Subscriptions", value: subscriptionsCount.count, note: `${activeSubscriptionsCount.count ?? 0} active or trialing`, icon: "↻" },
    { label: "Payments", value: paymentsCount.count, note: `${paidPaymentsCount.count ?? 0} marked paid`, icon: "₳" },
    { label: "AI generations", value: generationsCount.count, note: "Store creation and updates", icon: "AI" }
  ];

  return <main className="min-h-screen bg-slate-50">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
      <div className="flex items-center gap-4"><Image src="/images/vendorlogo.png" alt="Vendora" width={150} height={84} priority className="h-12 w-auto object-contain" /><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Platform control</p><h1 className="text-2xl font-black">Vendora Admin</h1></div></div>
      <div className="flex items-center gap-4 text-sm"><span className="hidden text-slate-500 sm:block">{user.email}</span><Link href="/dashboard" className="rounded-xl border border-slate-200 px-4 py-2 font-semibold hover:bg-slate-50">Merchant dashboard</Link><form action="/auth/logout" method="post"><button className="font-semibold text-slate-600 hover:text-slate-900">Log out</button></form></div>
    </div></header>
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-black">Platform overview</h2><p className="mt-1 text-sm text-slate-500">Live totals and recent activity across all merchant accounts.</p></div><p className="text-xs text-slate-400">Updated {dateTime(new Date().toISOString())}</p></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(card => <article key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500">{card.label}</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-sm font-black text-emerald-700">{card.icon}</span></div><p className="mt-3 text-3xl font-black tabular-nums">{card.value ?? "—"}</p><p className="mt-1 text-xs text-slate-500">{card.note}</p></article>)}</div>
      {errors.length > 0 && <div role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some platform data could not be loaded. Check that all database migrations have been applied and that the related tables exist.</div>}
      <nav className="mt-8 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm font-semibold">{[["#users","Users"],["#merchants","Merchants"],["#stores","Stores"],["#orders","Orders"],["#subscriptions","Subscriptions"],["#payments","Payments"],["#ai-activity","AI activity"]].map(([href,label]) => <a key={href} href={href} className="rounded-lg px-3 py-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800">{label}</a>)}</nav>

      <AdminUserManagement initialUsers={adminUsers}/>

      <section id="merchants" className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle eyebrow="Accounts" title="Merchants" count={merchantsCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Business</th><th className="px-4 py-3">Account email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">Joined</th></tr></thead><tbody className="divide-y divide-slate-100">{(merchantsResult.data ?? []).map(m => <tr key={m.id}><td className="px-4 py-3 font-semibold text-slate-900">{m.business_name}</td><td className="px-4 py-3 text-slate-600">{merchantEmail(m.owner_id)}</td><td className="px-4 py-3 text-slate-600">{m.phone || "—"}</td><td className="px-4 py-3 text-slate-600">{m.country_code || "—"}</td><td className="px-4 py-3 text-slate-500">{dateTime(m.created_at)}</td></tr>)}</tbody></Table>
        {(merchantsResult.data ?? []).length === 0 && <Empty>No merchant profiles found.</Empty>}
      </section>

      <section id="stores" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle eyebrow="Storefronts" title="Stores" count={storesCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Store</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Public URL</th><th className="px-4 py-3">Currency</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-slate-100">{(storesResult.data ?? []).map(s => <tr key={s.id}><td className="px-4 py-3 font-semibold">{s.name}</td><td className="px-4 py-3 text-slate-600">{merchantEmail(s.owner_id)}</td><td className="px-4 py-3"><a className="font-medium text-emerald-700 hover:underline" href={`/store/${s.slug}`} target="_blank" rel="noreferrer">/store/{s.slug}</a></td><td className="px-4 py-3 text-slate-600">{s.currency}</td><td className="px-4 py-3"><Status value={s.status}/></td><td className="px-4 py-3 text-slate-500">{dateTime(s.created_at)}</td></tr>)}</tbody></Table>
        {(storesResult.data ?? []).length === 0 && <Empty>No stores found.</Empty>}
      </section>

      <section id="orders" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle eyebrow="Commerce" title="Recent orders" count={ordersCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Merchant</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Order status</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Date</th></tr></thead><tbody className="divide-y divide-slate-100">{(ordersResult.data ?? []).map(o => <tr key={o.id}><td className="px-4 py-3 font-semibold">{o.order_number}</td><td className="px-4 py-3">{o.customer_name}</td><td className="px-4 py-3 text-slate-600">{merchantEmail(o.owner_id)}</td><td className="px-4 py-3 font-semibold">{money(o.total,o.currency)}</td><td className="px-4 py-3"><Status value={o.status}/></td><td className="px-4 py-3"><Status value={o.payment_status}/></td><td className="px-4 py-3 text-slate-500">{dateTime(o.created_at)}</td></tr>)}</tbody></Table>
        {(ordersResult.data ?? []).length === 0 && <Empty>No orders have been placed yet.</Empty>}
      </section>

      <section id="subscriptions" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle eyebrow="Billing" title="Subscriptions" count={subscriptionsCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Merchant</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Trial ends</th><th className="px-4 py-3">Period ends</th></tr></thead><tbody className="divide-y divide-slate-100">{(subscriptionsResult.data ?? []).map(s => <tr key={s.id}><td className="px-4 py-3 font-medium">{merchantEmail(s.owner_id)}</td><td className="px-4 py-3 capitalize">{s.plan_code}</td><td className="px-4 py-3"><Status value={s.status}/></td><td className="px-4 py-3 text-slate-500">{dateTime(s.trial_ends_at)}</td><td className="px-4 py-3 text-slate-500">{dateTime(s.current_period_end)}</td></tr>)}</tbody></Table>
        {(subscriptionsResult.data ?? []).length === 0 && <Empty>No subscriptions found.</Empty>}
      </section>

      <section id="payments" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle eyebrow="Transactions" title="Recent payments" count={paymentsCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Merchant</th><th className="px-4 py-3">Provider</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr></thead><tbody className="divide-y divide-slate-100">{(paymentsResult.data ?? []).map(p => <tr key={p.id}><td className="px-4 py-3 font-mono text-xs">{p.provider_reference || shortId(p.id)}</td><td className="px-4 py-3 text-slate-600">{merchantEmail(p.owner_id)}</td><td className="px-4 py-3 uppercase">{p.provider}</td><td className="px-4 py-3 font-semibold">{money(p.amount,p.currency)}</td><td className="px-4 py-3"><Status value={p.status}/></td><td className="px-4 py-3 text-slate-500">{dateTime(p.created_at)}</td></tr>)}</tbody></Table>
        {(paymentsResult.data ?? []).length === 0 && <Empty>No payment records found.</Empty>}
      </section>

      <section id="ai-activity" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle eyebrow="Automation" title="Recent AI activity" count={generationsCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Merchant</th><th className="px-4 py-3">Prompt</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th></tr></thead><tbody className="divide-y divide-slate-100">{(generationsResult.data ?? []).map(g => <tr key={g.id}><td className="px-4 py-3 text-slate-600">{merchantEmail(g.owner_id)}</td><td className="max-w-md px-4 py-3 text-slate-700"><span className="line-clamp-2">{g.prompt}</span></td><td className="px-4 py-3"><Status value={g.status}/></td><td className="px-4 py-3 text-slate-500">{dateTime(g.created_at)}</td></tr>)}</tbody></Table>
        {(generationsResult.data ?? []).length === 0 && <Empty>No AI generation records found.</Empty>}
      </section>
      <footer className="py-8 text-center text-xs text-slate-400">Vendora platform administration · Restricted access</footer>
    </div>
  </main>;
}
