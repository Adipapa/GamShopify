"use client";

import { useMemo, useState } from "react";

type Product = {
  id: string;
  store_id: string;
  owner_id: string;
  name: string;
  slug: string;
  price: number;
  stock_quantity: number;
  is_active: boolean;
  created_at: string;
  store_name: string;
  store_slug: string;
  currency: string;
};

type AuditEntry = {
  id: number;
  actor_id: string | null;
  actor_email?: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-GM", { style: "currency", currency }).format(Number(amount || 0));
const dateTime = (value: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export function AdminMarketplaceModeration({ initialProducts, auditEntries }: {
  initialProducts: Product[];
  auditEntries: AuditEntry[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [reasonById, setReasonById] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter(product => {
      const matchesQuery = !term || [product.name, product.store_name, product.store_slug, product.slug]
        .some(value => value.toLowerCase().includes(term));
      const matchesFilter = filter === "all" || (filter === "active" ? product.is_active : !product.is_active);
      return matchesQuery && matchesFilter;
    });
  }, [products, query, filter]);

  async function toggleProduct(product: Product) {
    const nextActive = !product.is_active;
    const reason = (reasonById[product.id] ?? "").trim();
    if (!nextActive && !reason) {
      setError("Add a short reason before hiding a product.");
      setMessage("");
      return;
    }
    setBusyId(product.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/products/" + product.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive, reason })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not update product.");
      setProducts(current => current.map(item => item.id === product.id ? { ...item, is_active: nextActive } : item));
      setReasonById(current => ({ ...current, [product.id]: "" }));
      setMessage(nextActive ? "Product restored to the marketplace." : "Product hidden from the marketplace.");
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "Could not update product.");
    } finally {
      setBusyId("");
    }
  }

  return <section id="marketplace-moderation" className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-widest text-rose-700">Trust & safety</p><h2 className="mt-1 text-xl font-black">Marketplace moderation</h2><p className="mt-1 text-sm text-slate-500">Review listings and hide products that violate marketplace rules. Vendors retain ownership and can contact support to appeal.</p></div>
      <div className="flex gap-2 text-xs"><span className="rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800">{products.filter(p => p.is_active).length} active</span><span className="rounded-full bg-slate-100 px-3 py-1.5 font-bold text-slate-700">{products.filter(p => !p.is_active).length} hidden</span></div>
    </div>
    <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]">
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search product or store…" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-600"/>
      <select value={filter} onChange={event => setFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option value="all">All listings</option><option value="active">Active only</option><option value="hidden">Hidden only</option></select>
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {message && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    <div className="mt-4 space-y-3">
      {filtered.map(product => <article key={product.id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{product.name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${product.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{product.is_active ? "Active" : "Hidden"}</span></div>
            <p className="mt-1 text-xs text-slate-500">{product.store_name} · /shop/{product.store_slug} · SKU / slug: {product.slug}</p>
            <p className="mt-2 text-sm font-semibold">{money(product.price, product.currency)} <span className="font-normal text-slate-500">· Stock: {product.stock_quantity}</span></p>
            <p className="mt-1 text-[10px] text-slate-400">Listed {dateTime(product.created_at)}</p>
          </div>
          <button type="button" disabled={busyId === product.id} onClick={() => toggleProduct(product)} className={`rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50 ${product.is_active ? "border border-rose-200 text-rose-700 hover:bg-rose-50" : "bg-emerald-700 text-white hover:bg-emerald-800"}`}>{busyId === product.id ? "Saving…" : product.is_active ? "Hide listing" : "Restore listing"}</button>
        </div>
        {product.is_active && <label className="mt-3 block text-xs font-semibold text-slate-600">Moderation reason (required when hiding)<input value={reasonById[product.id] ?? ""} onChange={event => setReasonById(current => ({ ...current, [product.id]: event.target.value }))} maxLength={300} placeholder="e.g. Misleading description or prohibited item" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>}
      </article>)}
      {filtered.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">No matching product listings.</p>}
    </div>
    <div className="mt-6 border-t border-slate-100 pt-5">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-sm font-black">Recent admin activity</h3><p className="mt-1 text-xs text-slate-500">Security and moderation actions recorded by the platform.</p></div><span className="text-xs text-slate-400">Latest {auditEntries.length}</span></div>
      <div className="mt-3 divide-y divide-slate-100">
        {auditEntries.map(entry => <div key={entry.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
          <div className="min-w-0"><p className="break-all text-xs font-bold text-slate-800">{entry.action.replaceAll(".", " ").replaceAll("_", " ")}</p><p className="mt-1 text-[10px] text-slate-500">By {entry.actor_email || "System"} · {entry.target_type || "Platform"} · {entry.target_id || "—"}{typeof entry.details?.reason === "string" ? " · " + entry.details.reason : ""}</p></div>
          <time className="shrink-0 text-[10px] text-slate-400">{dateTime(entry.created_at)}</time>
        </div>)}
        {auditEntries.length === 0 && <p className="py-5 text-center text-xs text-slate-500">No admin activity has been recorded yet.</p>}
      </div>
    </div>
  </section>;
}
