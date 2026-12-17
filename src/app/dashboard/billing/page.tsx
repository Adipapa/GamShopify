export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BillingActions } from "@/components/billing-actions";

export default async function BillingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: subscription }, { data: plans }, { data: invoices }] = await Promise.all([
    supabase.from("subscriptions").select("plan_code,status,trial_started_at,trial_ends_at,current_period_end,cancel_at_period_end").eq("owner_id", user.id).maybeSingle(),
    supabase.from("subscription_plans").select("code,name,monthly_price,currency,features").eq("is_active", true).order("monthly_price"),
    supabase.from("subscription_invoices").select("id,invoice_number,amount,currency,status,payment_link,due_date,paid_at,created_at").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(12)
  ]);
  const date = (value?: string | null) => value ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value)) : "—";
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
    <Link href="/dashboard" className="text-sm font-bold text-emerald-700">← Dashboard</Link>
    <h1 className="mt-6 text-3xl font-black">Plans and billing</h1>
    <p className="mt-2 text-slate-500">Your first 14 days are free. Plans are billed monthly in Gambian dalasi.</p>
    <section className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
      <div className="font-bold text-emerald-950">{subscription?.status==="trialing"?"Your free trial is active":"Your subscription status: "+(subscription?.status??"Not started")}</div>
      <p className="mt-2 text-sm text-emerald-900">{subscription?.status==="trialing"?"Trial ends "+date(subscription.trial_ends_at):subscription?.status==="active"?"Paid through "+date(subscription.current_period_end):"Choose a plan and complete your invoice to activate paid access."}</p>
      <p className="mt-2 text-xs leading-5 text-emerald-900">Payments are processed through Modem Pay hosted invoices. Vendora does not store card or mobile-money credentials. Monthly renewals require a new invoice; automatic recurring debits are not enabled.</p>
    </section>
    <BillingActions plans={(plans??[]) as Array<{code:string;name:string;monthly_price:number;currency:string;features?:Record<string,number>}>} currentPlan={subscription?.plan_code??"standard"} status={subscription?.status??"trialing"} cancelAtPeriodEnd={subscription?.cancel_at_period_end??false}/>
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-black">Billing history</h2>
      <div className="mt-4 space-y-3">{(invoices??[]).map(invoice=><div key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
        <div><p className="text-sm font-bold">{invoice.invoice_number}</p><p className="mt-1 text-xs text-slate-500">{date(invoice.created_at)} · Due {date(invoice.due_date)}</p></div>
        <div className="flex items-center gap-3"><div className="text-right"><p className="text-sm font-black">D {Number(invoice.amount).toLocaleString("en-GM")}</p><p className="text-xs capitalize text-slate-500">{invoice.status.replaceAll("_"," ")}</p></div>{invoice.payment_link&&invoice.status!=="paid"&&<a href={invoice.payment_link} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Pay invoice</a>}</div>
      </div>)}
      {(invoices??[]).length===0&&<p className="py-6 text-sm text-slate-500">No subscription invoices yet.</p>}</div>
    </section>
  </main>;
}
