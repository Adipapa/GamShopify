"use client";
import { useState } from "react";

type Plan = { code: string; name: string; monthly_price: number; currency: string; features?: Record<string, number> };
export function BillingActions({ plans, currentPlan, status, cancelAtPeriodEnd }: {
  plans: Plan[]; currentPlan: string; status: string; cancelAtPeriodEnd: boolean;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const plan = plans.find(item => item.code === "standard") ?? plans[0];
  async function pay() {
    if (!plan) return;
    setBusy("standard"); setError(""); setMessage("");
    try {
      const response = await fetch("/api/billing/invoice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planCode: plan.code }) });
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
  if (!plan) return <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">The Vendora subscription plan is temporarily unavailable. Please contact support.</p>;
  const products = Number(plan.features?.product_limit ?? 500);
  const stores = Number(plan.features?.store_limit ?? 1);
  const staff = Number(plan.features?.staff_limit ?? 3);
  return <div className="mt-8">
    <article className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
      <div className="bg-slate-950 px-6 py-6 text-white sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-300">One simple subscription</p><h2 className="mt-2 text-2xl font-black">Vendora Standard</h2></div>{currentPlan === "standard" && <span className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-bold text-emerald-200">Your plan</span>}</div>
        <div className="mt-5 flex items-end gap-2"><span className="text-5xl font-black">D {Number(plan.monthly_price).toLocaleString("en-GM")}</span><span className="pb-1 text-sm text-slate-300">/ month</span></div>
        <p className="mt-2 text-sm text-slate-300">Everything you need to run your online store.</p>
      </div>
      <div className="p-6 sm:p-8">
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center">
          <div><p className="text-xl font-black text-slate-950">{products.toLocaleString()}</p><p className="mt-1 text-[11px] text-slate-500">Products</p></div>
          <div><p className="text-xl font-black text-slate-950">{stores}</p><p className="mt-1 text-[11px] text-slate-500">Store</p></div>
          <div><p className="text-xl font-black text-slate-950">{staff}</p><p className="mt-1 text-[11px] text-slate-500">Staff accounts</p></div>
        </div>
        <ul className="mt-6 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
          {["Branded online storefront","Product sizes and colour variants","Order and inventory management","Customer reviews and ratings","Sales and revenue analytics","Customer receipts","Mobile-friendly dashboard","Customer notifications"].map(item=><li key={item} className="flex items-start gap-2"><span className="font-black text-emerald-600">✓</span>{item}</li>)}
        </ul>
        <p className="mt-6 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-900">Your first 14 days are free. After the trial, pay D500 monthly using a secure Modem Pay invoice. Each renewal requires a new invoice; automatic recurring debit is not enabled.</p>
        <button disabled={!!busy} onClick={pay} className="mt-5 w-full rounded-xl bg-emerald-700 px-4 py-3.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{busy === "standard" ? "Preparing invoice…" : status === "active" && currentPlan === "standard" ? "Pay monthly renewal · D500" : "Continue with Vendora Standard"}</button>
      </div>
    </article>
    {(status === "active" || status === "trialing") && <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><p className="text-sm font-bold">Subscription controls</p><p className="mt-1 text-xs text-slate-500">{cancelAtPeriodEnd ? "Cancellation is scheduled for the end of this paid period." : status === "trialing" ? "You can cancel your free trial at any time." : "You can cancel at the end of your paid period."}</p></div><button disabled={!!busy || cancelAtPeriodEnd} onClick={cancel} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-50">{busy === "cancel" ? "Updating…" : cancelAtPeriodEnd ? "Cancellation scheduled" : "Cancel subscription"}</button></div>}
    {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {message && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
  </div>;
}
