import { createAdminClient } from "@/lib/supabase/admin";

const money = (value: number, currency = "GMD") => new Intl.NumberFormat("en-GM", { style: "currency", currency }).format(value);
const date = (value?: string | null) => value ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value)) : "—";

export async function AdminSubscriptionFinance() {
  const admin = createAdminClient();
  const [subscriptionsResult, invoicesResult, plansResult, merchantsResult] = await Promise.all([
    admin.from("subscriptions").select("id,owner_id,plan_code,status,trial_started_at,trial_ends_at,current_period_start,current_period_end,trial_converted_at,cancelled_at,cancel_at_period_end,created_at").order("created_at", { ascending: false }).limit(5000),
    admin.from("subscription_invoices").select("id,owner_id,invoice_number,plan_code,amount,currency,status,due_date,paid_at,created_at,provider_invoice_id").order("created_at", { ascending: false }).limit(5000),
    admin.from("subscription_plans").select("code,name,monthly_price,currency,is_active"),
    admin.from("merchants").select("owner_id,business_name")
  ]);
  const errors = [subscriptionsResult.error, invoicesResult.error, plansResult.error, merchantsResult.error].filter(Boolean);
  const subscriptions = subscriptionsResult.data ?? [];
  const invoices = invoicesResult.data ?? [];
  const plans = plansResult.data ?? [];
  const names = new Map((merchantsResult.data ?? []).map(m => [m.owner_id, m.business_name] as const));
  const planByCode = new Map(plans.map(p => [p.code, p] as const));
  const now = Date.now();
  const active = subscriptions.filter(s => s.status === "active" && s.current_period_end && new Date(s.current_period_end).getTime() > now && (!s.current_period_start || new Date(s.current_period_start).getTime() <= now));
  const mrr = new Map<string, number>();
  for (const sub of active) {
    const plan = planByCode.get(sub.plan_code);
    if (plan) mrr.set(plan.currency || "GMD", (mrr.get(plan.currency || "GMD") ?? 0) + Number(plan.monthly_price));
  }
  const paid = invoices.filter(i => i.status === "paid");
  const outstanding = invoices.filter(i => ["not_paid", "overdue"].includes(i.status));
  const totalByCurrency = (rows: typeof invoices) => {
    const totals = new Map<string, number>();
    for (const row of rows) totals.set(row.currency || "GMD", (totals.get(row.currency || "GMD") ?? 0) + Number(row.amount || 0));
    return totals;
  };
  const collected = totalByCurrency(paid);
  const due = totalByCurrency(outstanding);
  const trialStarts = subscriptions.length;
  const conversions = subscriptions.filter(s => !!s.trial_converted_at).length;
  const cancellations = subscriptions.filter(s => !!s.cancelled_at || s.status === "cancelled" || !!s.cancel_at_period_end).length;
  const trials = subscriptions.filter(s => s.status === "trialing" && new Date(s.trial_ends_at).getTime() > now).length;
  const expiredTrials = subscriptions.filter(s => s.status === "expired").length;
  const pastDue = subscriptions.filter(s => s.status === "past_due").length;
  const conversionRate = trialStarts ? conversions / trialStarts * 100 : 0;
  const currencies = [...new Set([...mrr.keys(), ...collected.keys(), ...due.keys(), "GMD"])];
  const recentInvoices = invoices.slice(0, 12);
  const months = Array.from({ length: 12 }, (_, index) => {
    const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); d.setMonth(d.getMonth() - 11 + index);
    return { key: d.toISOString().slice(0,7), label: new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit" }).format(d) };
  });
  const revenueByMonth = new Map<string, Map<string, number>>();
  for (const invoice of paid) {
    if (!invoice.paid_at) continue;
    const key = new Date(invoice.paid_at).toISOString().slice(0,7);
    const currency = invoice.currency || "GMD";
    const values = revenueByMonth.get(currency) ?? new Map<string, number>();
    values.set(key, (values.get(key) ?? 0) + Number(invoice.amount || 0));
    revenueByMonth.set(currency, values);
  }

  return <section id="subscription-finance" className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
    <div className="mb-4"><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Platform billing</p><h2 className="mt-1 text-xl font-black">Subscription financials</h2><p className="mt-1 text-xs leading-5 text-slate-500">Income is counted only when Modem Pay confirms an invoice as paid. MRR is the current monthly plan value of paid, in-period subscriptions; trials and unpaid invoices are excluded.</p></div>
    {errors.length > 0 && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Some subscription finance data could not be loaded. Confirm the billing migration is applied.</p>}
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      <article className="rounded-xl bg-emerald-50 p-3"><p className="text-[10px] font-bold uppercase text-emerald-800">Monthly recurring revenue</p><p className="mt-2 text-xl font-black text-emerald-950">{money(mrr.get("GMD")??0)}</p><p className="mt-1 text-[10px] text-emerald-800">{active.length} active paid subscriptions</p></article>
      <article className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Collected to date</p><p className="mt-2 text-xl font-black">{money(collected.get("GMD")??0)}</p><p className="mt-1 text-[10px] text-slate-500">{paid.length} paid invoices</p></article>
      <article className="rounded-xl bg-amber-50 p-3"><p className="text-[10px] font-bold uppercase text-amber-800">Outstanding invoices</p><p className="mt-2 text-xl font-black text-amber-950">{money(due.get("GMD")??0)}</p><p className="mt-1 text-[10px] text-amber-800">{outstanding.length} awaiting payment</p></article>
      <article className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Trial conversion</p><p className="mt-2 text-xl font-black">{conversionRate.toFixed(1)}%</p><p className="mt-1 text-[10px] text-slate-500">{conversions} converted of {trialStarts} trials</p></article>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[["Active trials",trials],["Expired trials",expiredTrials],["Past due",pastDue],["Cancellations",cancellations]].map(([label,value])=><div key={label} className="rounded-xl border border-slate-200 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-black tabular-nums">{value}</p></div>)}
    </div>
    <div className="mt-6"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-black">Monthly subscription income</h3><span className="text-[10px] text-slate-400">Last 12 months · paid invoices only</span></div>
      {currencies.map(currency=>{const values=revenueByMonth.get(currency)??new Map<string,number>();const max=Math.max(1,...months.map(m=>values.get(m.key)??0));return <div key={currency} className="mt-3"><p className="text-xs font-bold text-slate-600">{currency}</p><div className="mt-2 grid h-28 grid-cols-12 items-end gap-1">{months.map(m=>{const value=values.get(m.key)??0;return <div key={m.key} className="flex h-full min-w-0 flex-col justify-end gap-1" title={m.label+": "+money(value,currency)}><div className="flex h-full items-end"><div className="w-full rounded-t bg-emerald-500" style={{height:value?Math.max(5,value/max*100)+"%":"0%"}}/></div><span className="text-center text-[8px] text-slate-400">{m.label.split(" ")[0]}</span></div>;})}</div></div>;})}
    </div>
    <div className="mt-6"><h3 className="mb-3 text-sm font-black">Subscription invoices and receivables</h3><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Invoice</th><th className="p-3">Merchant</th><th className="p-3">Plan</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Due / paid</th></tr></thead><tbody className="divide-y divide-slate-100">{recentInvoices.map(i=><tr key={i.id}><td className="p-3 font-mono text-xs">{i.invoice_number}</td><td className="p-3">{names.get(i.owner_id)??i.owner_id.slice(0,8)}</td><td className="p-3 capitalize">{i.plan_code}</td><td className="p-3 font-semibold">{money(Number(i.amount),i.currency)}</td><td className="p-3"><span className={"rounded-full px-2 py-1 text-xs font-semibold "+(i.status==="paid"?"bg-emerald-50 text-emerald-700":i.status==="overdue"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-800")}>{i.status.replaceAll("_"," ")}</span></td><td className="p-3 text-slate-500">{date(i.paid_at??i.due_date)}</td></tr>)}</tbody></table>{recentInvoices.length===0&&<p className="py-6 text-center text-sm text-slate-500">No subscription invoices have been issued yet.</p>}</div></div>
    <p className="mt-4 text-[10px] leading-4 text-slate-500">Collected figures are gross paid invoice amounts. Net settlement after Modem Pay processing fees must be reconciled against provider settlement reports; those fees are not inferred here.</p>
  </section>;
}
