export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";
import { AdminUserManagement } from "@/components/admin-user-management";
import { AdminSubscriptionFinance } from "@/components/admin-subscription-finance";
import { AdminPlatformOperations } from "@/components/admin-platform-operations";
import { AdminMarketplaceModeration } from "@/components/admin-marketplace-moderation";
import { AdminStoreManagement } from "@/components/admin-store-management";
import { AdminComplaints } from "@/components/admin-complaints";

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
  return <div className="overflow-x-auto"><table className="admin-data-table w-full min-w-[680px] text-left text-sm">{children}</table></div>;
}

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!user.email || !platformAdminEmails.includes(user.email.toLowerCase())) redirect("/dashboard");

  const admin = createAdminClient();
  const revenueSince = new Date();
  revenueSince.setDate(1);
  revenueSince.setMonth(revenueSince.getMonth() - 11);
  revenueSince.setHours(0,0,0,0);
  const [
    merchantsCount, storesCount, publishedCount, ordersCount, pendingOrdersCount,
    productsCount, customersCount, subscriptionsCount, activeSubscriptionsCount,
    paymentsCount, paidPaymentsCount, generationsCount,
    merchantsResult, storesResult, ordersResult, subscriptionsResult, paymentsResult, generationsResult,
    usersResult, revenueHistoryResult, unpaidOrdersResult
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
    admin.from("stores").select("id,owner_id,name,slug,status,currency,verified_business,trusted_seller,created_at").order("created_at", { ascending: false }).limit(1000),
    admin.from("orders").select("id,owner_id,store_id,order_number,customer_name,total,currency,status,payment_status,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("subscriptions").select("id,owner_id,plan_code,status,trial_ends_at,current_period_end,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("payments").select("id,owner_id,store_id,order_id,amount,currency,status,provider,provider_reference,created_at").order("created_at", { ascending: false }).limit(8),
    admin.from("ai_generations").select("id,owner_id,store_id,status,prompt,created_at").order("created_at", { ascending: false }).limit(8),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("payments").select("amount,currency,status,paid_at,created_at").eq("status","paid").gte("paid_at",revenueSince.toISOString()).order("paid_at",{ascending:true}).limit(5000),
    admin.from("orders").select("total,currency").eq("payment_status","unpaid").neq("status","cancelled").limit(5000)
  ]);

  const [moderationProductsResult, auditEntriesResult, complaintsResult] = await Promise.all([
    admin.from("products").select("id,store_id,owner_id,name,slug,price,stock_quantity,is_active,created_at").order("created_at", { ascending: false }).limit(150),
    admin.from("audit_logs").select("id,actor_id,action,target_type,target_id,details,created_at").order("created_at", { ascending: false }).limit(30),
    admin.from("order_complaints").select("id,order_id,store_id,owner_id,order_number,customer_name,customer_phone,category,description,status,admin_resolution,admin_internal_note,created_at").order("created_at", { ascending: false }).limit(200)
  ]);
  const moderationStoreIds = [...new Set((moderationProductsResult.data ?? []).map(product => product.store_id))];
  const moderationStoresResult = moderationStoreIds.length
    ? await admin.from("stores").select("id,name,slug,currency").in("id", moderationStoreIds)
    : { data: [], error: null };
  const moderationStores = new Map((moderationStoresResult.data ?? []).map(store => [store.id, store] as const));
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

  const moderationProducts = (moderationProductsResult.data ?? []).map(product => {
    const store = moderationStores.get(product.store_id);
    return {
      ...product,
      store_name: store?.name ?? "Unknown store",
      store_slug: store?.slug ?? "",
      currency: store?.currency ?? "GMD"
    };
  });
  const adminComplaints = (complaintsResult.data ?? []).map(complaint => ({ ...complaint, store_name: (storesResult.data ?? []).find(store => store.id === complaint.store_id)?.name ?? "Store " + shortId(complaint.store_id), owner_email: merchantEmail(complaint.owner_id) }));
  const auditEntries = (auditEntriesResult.data ?? []).map(entry => ({
    ...entry,
    actor_email: entry.actor_id ? userEmails.get(entry.actor_id) ?? entry.actor_id.slice(0, 8) : "System",
    details: entry.details && typeof entry.details === "object" && !Array.isArray(entry.details)
      ? entry.details as Record<string, unknown>
      : {}
  }));

  const monthKeys = Array.from({length:12},(_,index)=>{const date=new Date(revenueSince.getTime());date.setMonth(revenueSince.getMonth()+index);return date.toISOString().slice(0,7);});
  const monthLabels = monthKeys.map(key=>new Intl.DateTimeFormat("en-GB",{month:"short"}).format(new Date(key+"-01T12:00:00Z")));
  const revenueByCurrency = new Map<string,Map<string,number>>();
  for(const payment of revenueHistoryResult.data??[]){const currency=payment.currency||"GMD";const key=new Date(payment.paid_at??payment.created_at).toISOString().slice(0,7);if(!monthKeys.includes(key))continue;const monthly=revenueByCurrency.get(currency)??new Map<string,number>();monthly.set(key,(monthly.get(key)??0)+Number(payment.amount||0));revenueByCurrency.set(currency,monthly);}
  const collectedByCurrency = new Map<string,number>();
  for(const [currency,monthly] of revenueByCurrency)collectedByCurrency.set(currency,[...monthly.values()].reduce((sum,value)=>sum+value,0));
  const unpaidByCurrency = new Map<string,number>();
  for(const order of unpaidOrdersResult.data??[]){const currency=order.currency||"GMD";unpaidByCurrency.set(currency,(unpaidByCurrency.get(currency)??0)+Number(order.total||0));}
  const revenueCurrencies = [...new Set([...collectedByCurrency.keys(),...unpaidByCurrency.keys()])];
  const revenueCurrencyList = revenueCurrencies.length?revenueCurrencies:["GMD"];
  const errors = [merchantsResult.error, storesResult.error, ordersResult.error, subscriptionsResult.error, paymentsResult.error, generationsResult.error, revenueHistoryResult.error, unpaidOrdersResult.error, moderationProductsResult.error, auditEntriesResult.error, moderationStoresResult.error, complaintsResult.error].filter(Boolean);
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
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 sm:gap-4 sm:px-6 sm:py-4">
      <div className="flex items-center gap-4"><Image src="/images/vendorlogo.png" alt="Vendora" width={150} height={84} priority className="h-10 w-auto object-contain sm:h-12" /><div><p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 sm:text-xs">Platform control</p><h1 className="text-xl font-black sm:text-2xl">Vendora Admin</h1></div></div>
      <div className="flex items-center gap-4 text-sm"><span className="hidden text-slate-500 sm:block">{user.email}</span><Link href="/dashboard" className="rounded-xl border border-slate-200 px-4 py-2 font-semibold hover:bg-slate-50">Merchant dashboard</Link><form action="/auth/logout" method="post"><button className="font-semibold text-slate-600 hover:text-slate-900">Log out</button></form></div>
    </div></header>
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-black">Platform overview</h2><p className="mt-1 text-sm text-slate-500">Live totals and recent activity across all merchant accounts.</p></div><p className="text-xs text-slate-400">Updated {dateTime(new Date().toISOString())}</p></div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-4 xl:grid-cols-4">{cards.map(card => <article key={card.label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5"><div className="flex items-center justify-between gap-1"><p className="text-xs font-semibold text-slate-500 sm:text-sm">{card.label}</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-sm font-black text-emerald-700">{card.icon}</span></div><p className="mt-3 break-words text-2xl font-black tabular-nums sm:text-3xl">{card.value ?? "—"}</p><p className="mt-1 text-xs text-slate-500">{card.note}</p></article>)}</div>
      <section id="revenue" className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:mt-6 sm:p-5">
        <SectionTitle eyebrow="Financial performance" title="Revenue analytics"/>
        <p className="mb-4 text-xs leading-5 text-slate-500">Merchant sales payments and Vendora subscription billing are separate. Merchant payment figures below exclude unpaid customer orders; subscription income, MRR and receivables are reported in the dedicated platform billing section.</p>
        <div className="grid grid-cols-2 gap-2 sm:gap-4">
          <article className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">Vendora subscription income</p><p className="mt-2 text-lg font-black text-slate-800 sm:text-xl">Tracked separately below</p><p className="mt-1 text-[10px] leading-4 text-slate-500">Paid subscription invoices, recurring revenue, trial conversions and outstanding invoices are shown in Platform billing.</p></article>
          {revenueCurrencyList.map(currency=><article key={currency} className="rounded-xl bg-slate-50 p-3 sm:p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">Merchant payments collected · {currency}</p><p className="mt-2 break-words text-xl font-black tabular-nums sm:text-2xl">{money(collectedByCurrency.get(currency)??0,currency)}</p><p className="mt-1 text-[10px] text-slate-500">{(revenueByCurrency.get(currency)?.size??0)} months with payments</p></article>)}
          {revenueCurrencyList.map(currency=><article key={"unpaid-"+currency} className="rounded-xl bg-amber-50 p-3 sm:p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 sm:text-xs">Unpaid order value · {currency}</p><p className="mt-2 break-words text-xl font-black tabular-nums text-amber-950 sm:text-2xl">{money(unpaidByCurrency.get(currency)??0,currency)}</p><p className="mt-1 text-[10px] text-amber-800">Not collected revenue</p></article>)}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-black">Monthly merchant payments collected</h3><span className="text-[10px] text-slate-400">Last 12 months · paid transactions only</span></div>
        {revenueCurrencyList.map(currency=>{const monthly=revenueByCurrency.get(currency)??new Map<string,number>();const max=Math.max(1,...monthKeys.map(key=>monthly.get(key)??0));return <div key={"chart-"+currency} className="mt-4"><p className="mb-2 text-xs font-bold text-slate-600">{currency}</p><div className="grid h-36 grid-cols-12 items-end gap-1 sm:h-48 sm:gap-2">{monthKeys.map((key,index)=>{const value=monthly.get(key)??0;const height=value?Math.max(5,value/max*100):0;return <div key={key} className="flex h-full min-w-0 flex-col items-center justify-end gap-1" title={monthLabels[index]+": "+money(value,currency)}><div className="flex h-full w-full items-end"><div className="w-full rounded-t-md bg-emerald-500" style={{height:height+"%"}}/></div><span className="text-[9px] text-slate-400 sm:text-[10px]">{monthLabels[index]}</span></div>;})}</div></div>;})}
        {revenueHistoryResult.error&&<p className="mt-3 text-xs text-rose-600">Revenue history could not be loaded.</p>}
        {!revenueHistoryResult.error&&(revenueHistoryResult.data??[]).length===0&&<p className="mt-3 rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">No paid payment records in the selected period. This is zero collected revenue, not missing sales data.</p>}
      </section>
      {errors.length > 0 && <div role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some platform data could not be loaded. Check that all database migrations have been applied and that the related tables exist.</div>}
      <nav aria-label="Admin sections" className="sticky top-0 z-20 mt-5 flex flex-nowrap gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white/95 p-2 text-xs font-semibold shadow-sm backdrop-blur sm:mt-8 sm:flex-wrap sm:gap-2 sm:p-3 sm:text-sm">{[["#revenue","Revenue"],["#platform-operations","Platform operations"],["#store-management","Store controls"],["#customer-complaints","Complaints"],["#subscription-finance","Subscription finance"],["#marketplace-moderation","Marketplace moderation"],["#users","Users"],["#merchants","Merchants"],["#stores","Stores"],["#orders","Orders"],["#subscriptions","Subscriptions"],["#payments","Payments"],["#ai-activity","AI activity"],["/admin/verifications","Business verification"]].map(([href,label]) => <a key={href} href={href} className="rounded-lg px-3 py-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800">{label}</a>)}</nav>

      <AdminPlatformOperations/>
      <AdminStoreManagement initialStores={(storesResult.data ?? []).map(store => ({ id: store.id, owner_id: store.owner_id, name: store.name, slug: store.slug, status: store.status, created_at: store.created_at }))} ownerEmails={Object.fromEntries(userEmails)}/>
      <AdminComplaints initialComplaints={adminComplaints}/>
      <AdminSubscriptionFinance/>

      <AdminUserManagement initialUsers={adminUsers}/>
      <AdminMarketplaceModeration initialProducts={moderationProducts} auditEntries={auditEntries}/>

      <section id="merchants" className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:mt-8 sm:p-5"><SectionTitle eyebrow="Accounts" title="Merchants" count={merchantsCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Business</th><th className="px-4 py-3">Account email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">Joined</th></tr></thead><tbody className="divide-y divide-slate-100">{(merchantsResult.data ?? []).map(m => <tr key={m.id}><td className="px-4 py-3 font-semibold text-slate-900">{m.business_name}</td><td className="px-4 py-3 text-slate-600">{merchantEmail(m.owner_id)}</td><td className="px-4 py-3 text-slate-600">{m.phone || "—"}</td><td className="px-4 py-3 text-slate-600">{m.country_code || "—"}</td><td className="px-4 py-3 text-slate-500">{dateTime(m.created_at)}</td></tr>)}</tbody></Table>
        {(merchantsResult.data ?? []).length === 0 && <Empty>No merchant profiles found.</Empty>}
      </section>

      <section id="stores" className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:mt-6 sm:p-5"><SectionTitle eyebrow="Storefronts" title="Stores" count={storesCount.count}/>
        <Table><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Store</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Public URL</th><th className="px-4 py-3">Currency</th><th className="px-4 py-3">Trust badges</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-slate-100">{(storesResult.data ?? []).map(s => <tr key={s.id}><td className="px-4 py-3 font-semibold">{s.name}</td><td className="px-4 py-3 text-slate-600">{merchantEmail(s.owner_id)}</td><td className="px-4 py-3"><a className="font-medium text-emerald-700 hover:underline" href={`/store/${s.slug}`} target="_blank" rel="noreferrer">/store/{s.slug}</a></td><td className="px-4 py-3 text-slate-600">{s.currency}</td><td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{s.verified_business && <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">Verified</span>}{s.trusted_seller && <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">Trusted</span>}{!s.verified_business && !s.trusted_seller && <span className="text-xs text-slate-400">None</span>}</div></td><td className="px-4 py-3"><Status value={s.status}/></td><td className="px-4 py-3 text-slate-500">{dateTime(s.created_at)}</td></tr>)}</tbody></Table>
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
      <style>{`
        @media(max-width:640px){
          .admin-data-table{display:block!important;min-width:0!important;width:100%}
          #users .admin-users-table{display:block!important;min-width:0!important;width:100%}
          #users .admin-users-table thead{display:none}
          #users .admin-users-table tbody{display:grid;gap:10px}
          #users .admin-users-table tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border:1px solid #e2e8f0;border-radius:12px;padding:6px;background:#fff}
          #users .admin-users-table tbody td{display:flex;min-width:0;flex-direction:column;overflow-wrap:anywhere;border:0;padding:8px;font-size:12px}
          #users .admin-users-table tbody td:before{margin-bottom:4px;color:#94a3b8;font-size:9px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
          #users .admin-users-table td:nth-child(1):before{content:"User"}#users .admin-users-table td:nth-child(2):before{content:"Business"}#users .admin-users-table td:nth-child(3):before{content:"Email status"}#users .admin-users-table td:nth-child(4):before{content:"Account"}#users .admin-users-table td:nth-child(5):before{content:"Joined"}#users .admin-users-table td:nth-child(6):before{content:"Action"}
          .admin-data-table thead{display:none}
          .admin-data-table tbody{display:grid;gap:10px}
          .admin-data-table tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border:1px solid #e2e8f0;border-radius:12px;padding:6px;background:#fff}
          .admin-data-table tbody td{display:flex;min-width:0;flex-direction:column;overflow-wrap:anywhere;border:0;padding:8px;font-size:12px}
          .admin-data-table tbody td:before{margin-bottom:4px;color:#94a3b8;font-size:9px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
          #merchants .admin-data-table td:nth-child(1):before{content:"Business"}#merchants .admin-data-table td:nth-child(2):before{content:"Account email"}#merchants .admin-data-table td:nth-child(3):before{content:"Phone"}#merchants .admin-data-table td:nth-child(4):before{content:"Country"}#merchants .admin-data-table td:nth-child(5):before{content:"Joined"}
          #stores .admin-data-table td:nth-child(1):before{content:"Store"}#stores .admin-data-table td:nth-child(2):before{content:"Owner"}#stores .admin-data-table td:nth-child(3):before{content:"Store URL"}#stores .admin-data-table td:nth-child(4):before{content:"Currency"}#stores .admin-data-table td:nth-child(5):before{content:"Trust badges"}#stores .admin-data-table td:nth-child(6):before{content:"Status"}#stores .admin-data-table td:nth-child(7):before{content:"Created"}
          #orders .admin-data-table td:nth-child(1):before{content:"Order"}#orders .admin-data-table td:nth-child(2):before{content:"Customer"}#orders .admin-data-table td:nth-child(3):before{content:"Merchant"}#orders .admin-data-table td:nth-child(4):before{content:"Order value"}#orders .admin-data-table td:nth-child(5):before{content:"Order status"}#orders .admin-data-table td:nth-child(6):before{content:"Payment status"}#orders .admin-data-table td:nth-child(7):before{content:"Date"}
          #subscriptions .admin-data-table td:nth-child(1):before{content:"Merchant"}#subscriptions .admin-data-table td:nth-child(2):before{content:"Plan"}#subscriptions .admin-data-table td:nth-child(3):before{content:"Status"}#subscriptions .admin-data-table td:nth-child(4):before{content:"Trial ends"}#subscriptions .admin-data-table td:nth-child(5):before{content:"Period ends"}
          #payments .admin-data-table td:nth-child(1):before{content:"Reference"}#payments .admin-data-table td:nth-child(2):before{content:"Merchant"}#payments .admin-data-table td:nth-child(3):before{content:"Provider"}#payments .admin-data-table td:nth-child(4):before{content:"Amount"}#payments .admin-data-table td:nth-child(5):before{content:"Status"}#payments .admin-data-table td:nth-child(6):before{content:"Date"}
          #ai-activity .admin-data-table td:nth-child(1):before{content:"Merchant"}#ai-activity .admin-data-table td:nth-child(2):before{content:"Prompt"}#ai-activity .admin-data-table td:nth-child(3):before{content:"Status"}#ai-activity .admin-data-table td:nth-child(4):before{content:"Date"}
        }
      `}</style>
      <footer className="py-8 text-center text-xs text-slate-400">Vendora platform administration · Restricted access</footer>
    </div>
  </main>;
}
