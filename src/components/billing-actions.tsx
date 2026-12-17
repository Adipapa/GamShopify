"use client";
import { useState } from "react";

type Plan = { code: string; name: string; monthly_price: number; currency: string; features?: Record<string, number> };
export function BillingActions({ plans, currentPlan, status, cancelAtPeriodEnd }: {
  plans: Plan[]; currentPlan: string; status: string; cancelAtPeriodEnd: boolean;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function pay(planCode: string) {
    setBusy(planCode); setError(""); setMessage("");
    try {
      const response = await fetch("/api/billing/invoice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planCode }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not prepare invoice.");
      if (!result.paymentLink) throw new Error("The payment provider did not return a checkout link.");
      window.location.assign(result.paymentLink);
    } catch (e) { setError(e instanceof Error ? e.message : "Billing request failed."); setBusy(""); }
  }
  async function cancel() {
    if (!window.confirm("Cancel your Vendora subscription? Active plans remain available until the paid period ends.")) return;
    setBusy("cancel"); setError(""); setMessage("");
    try {
      const response = await fetch("/api/billing/cancel", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not cancel subscription.");
      setMessage(result.message || "Cancellation updated.");
      window.location.reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Cancellation failed."); setBusy(""); }
  }
  return <div className="mt-8">
    <div className="grid gap-5 md:grid-cols-3">{plans.map(plan => <article key={plan.code} className={"rounded-2xl border bg-white p-6 "+(currentPlan===plan.code?"border-emerald-500 ring-1 ring-emerald-500":"border-slate-200")}>
      <div className="flex items-center justify-between gap-2"><div className="text-lg font-extrabold">{plan.name}</div>{currentPlan===plan.code&&<span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">Current plan</span>}</div>
      <div className="mt-4 text-3xl font-black">D {Number(plan.monthly_price).toLocaleString("en-GM")}<span className="text-sm font-medium text-slate-500"> / month</span></div>
      <p className="mt-2 text-xs text-slate-500">Billed monthly. No automatic debit: each renewal is paid using a new secure invoice.</p>
      <div className="mt-5 text-sm text-slate-600">{Number(plan.features?.product_limit??0).toLocaleString()} products · {Number(plan.features?.staff_limit??1)} staff account(s)</div>
      <button disabled={!!busy} onClick={()=>pay(plan.code)} className="mt-6 w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{busy===plan.code?"Preparing invoice…":status==="active"&&currentPlan===plan.code?"Pay monthly renewal":"Choose "+plan.name}</button>
    </article>)}</div>
    {(status==="active"||status==="trialing")&&<div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><p className="text-sm font-bold">Subscription controls</p><p className="mt-1 text-xs text-slate-500">{cancelAtPeriodEnd?"Cancellation is scheduled for the end of this paid period.":status==="trialing"?"You can cancel your free trial at any time.":"You can cancel at the end of your paid period."}</p></div><button disabled={!!busy||cancelAtPeriodEnd} onClick={cancel} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-50">{busy==="cancel"?"Updating…":cancelAtPeriodEnd?"Cancellation scheduled":"Cancel subscription"}</button></div>}
    {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message&&<p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
  </div>;
}
