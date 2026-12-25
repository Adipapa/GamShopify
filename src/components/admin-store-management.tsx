"use client";

import { useMemo, useState } from "react";

type Store = {
  id: string; owner_id: string; name: string; slug: string; status: string; created_at: string;
};

const date = (value: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));

export function AdminStoreManagement({ initialStores, ownerEmails }: { initialStores: Store[]; ownerEmails: Record<string, string> }) {
  const [stores, setStores] = useState(initialStores);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return stores.filter(store => {
      const matches = !term || [store.name, store.slug, ownerEmails[store.owner_id] || ""].some(value => value.toLowerCase().includes(term));
      return matches && (filter === "all" || store.status === filter);
    });
  }, [stores, query, filter, ownerEmails]);

  async function updateStore(store: Store, requestedAction?: "publish" | "suspend" | "restore") {
    const action = requestedAction ?? (store.status === "suspended" ? "restore" : "suspend");
    const reason = (reasons[store.id] || "").trim();
    if (action === "suspend" && !reason) { setError("Enter a reason before suspending this store."); setMessage(""); return; }
    const confirmation = action === "publish" ? "Approve and publish this store? It will become publicly visible." : action === "suspend" ? "Suspend this store? Its public storefront will become unavailable." : "Restore this store?";
    if (!window.confirm(confirmation)) return;
    setBusy(store.id); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/stores/" + store.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not update store.");
      setStores(current => current.map(item => item.id === store.id ? { ...item, status: body.status } : item));
      setReasons(current => ({ ...current, [store.id]: "" }));
      setMessage(action === "publish" ? "Store approved and published." : action === "suspend" ? "Store suspended. The public storefront is unavailable." : "Store restored.");
    } catch (value) { setError(value instanceof Error ? value.message : "Could not update store."); }
    finally { setBusy(""); }
  }

  return <section id="store-management" className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-rose-700">Platform control</p><h2 className="mt-1 text-xl font-black">Store review & publishing</h2><p className="mt-1 text-sm text-slate-500">Approve submitted stores before they become public, or suspend and restore stores. Every action is recorded in the admin audit log.</p></div><div className="flex gap-2 text-xs"><span className="rounded-full bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800">{stores.filter(s => s.status === "published").length} published</span><span className="rounded-full bg-rose-50 px-3 py-1.5 font-bold text-rose-800">{stores.filter(s => s.status === "suspended").length} suspended</span></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]"><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search store, URL or owner email…" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"/><select value={filter} onChange={event => setFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option value="all">All stores</option><option value="published">Published</option><option value="pending_review">Pending review</option><option value="draft">Draft</option><option value="suspended">Suspended</option></select></div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{message && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    <div className="mt-4 space-y-3">{filtered.map(store => <article key={store.id} className="rounded-xl border border-slate-200 p-3 sm:p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-bold">{store.name}</h3><p className="mt-1 break-all text-xs text-slate-500">/shop/{store.slug} · {ownerEmails[store.owner_id] || store.owner_id.slice(0, 8)}</p><p className="mt-1 text-[10px] text-slate-400">Created {date(store.created_at)} · <span className="font-semibold capitalize">{store.status}</span></p></div><div className="flex flex-wrap gap-2">{store.status === "pending_review" && <button type="button" disabled={busy === store.id} onClick={() => updateStore(store, "publish")} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{busy === store.id ? "Saving…" : "Approve & publish"}</button>}<button type="button" disabled={busy === store.id} onClick={() => updateStore(store)} className={`rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50 ${store.status === "suspended" ? "bg-emerald-700 text-white hover:bg-emerald-800" : "border border-rose-200 text-rose-700 hover:bg-rose-50"}`}>{busy === store.id ? "Saving…" : store.status === "suspended" ? "Restore store" : "Suspend store"}</button></div></div>{store.status !== "suspended" && <label className="mt-3 block text-xs font-semibold text-slate-600">Reason (required to suspend)<input value={reasons[store.id] || ""} onChange={event => setReasons(current => ({ ...current, [store.id]: event.target.value }))} maxLength={500} placeholder="e.g. Fraudulent listings or repeated policy violations" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>}</article>)}{filtered.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">No matching stores.</p>}</div>
  </section>;
}
