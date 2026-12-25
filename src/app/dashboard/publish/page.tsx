"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CurrentStore = { id: string; slug: string; name: string; status: string } | null;
const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "vendora.gm";

export default function PublishPage() {
  const [store, setStore] = useState<CurrentStore>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/store/current")
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load your store.");
        setStore(data.store ?? null);
      })
      .catch(() => setError("Could not load your store. Refresh and try again."));
  }, []);

  async function publish() {
    if (!store) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/store/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: store.id })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Publish failed.");
      setStore({ ...store, status: body.status ?? "pending_review" });
      setMessage(body.message ?? "Your store has been submitted for admin review.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publish failed.");
    } finally {
      setBusy(false);
    }
  }

  const storefrontUrl = store ? `https://${rootDomain}/shop/${store.slug}` : "";

  return <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-12">
    <Link href="/dashboard/preview" className="text-sm font-bold text-blue-700">← Back to preview</Link>
    <h1 className="mt-5 text-2xl font-black sm:mt-7 sm:text-3xl">Publish your webshop</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600 sm:leading-7">Your template and products are ready. Submit your store for admin review. It will become public only after a Vendora administrator approves it.</p>
    <div className="mt-6 rounded-2xl border bg-white p-4 sm:mt-8 sm:p-6">
      <div className="font-bold">Your customer-facing store address</div>
      {store?.status === "published" ? <a href={storefrontUrl} target="_blank" rel="noreferrer" className="mt-2 block break-all text-sm font-semibold text-blue-700 underline">{storefrontUrl}</a> : store ? <p className="mt-2 break-all text-sm text-slate-600">{storefrontUrl} <span className="text-slate-500">(available after admin approval)</span></p> : <p className="mt-2 text-sm text-slate-500">Loading store details…</p>}
      <p className="mt-4 text-sm text-slate-600">Status: <span className="font-bold capitalize">{store?.status ?? "Loading"}</span></p>
      {store?.status === "pending_review" ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="font-bold text-amber-900">Awaiting admin approval</p>
          <p className="mt-1 text-sm text-amber-800">Your store is not public yet. Vendora will make it visible after an administrator approves it.</p>
        </div>
      ) : store?.status !== "published" ? (
        <button disabled={!store || busy} onClick={publish} className="mt-6 min-h-12 w-full rounded-xl bg-blue-700 px-5 py-3 font-bold text-white disabled:opacity-40 sm:w-auto">
          {busy ? "Submitting…" : "Submit for admin review"}
        </button>
      ) : (
      ) : (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-bold text-emerald-900">Your webshop is published and live.</p>
          <p className="mt-1 text-sm text-emerald-800">Customers can now visit your store using the address above.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="inline-flex items-center justify-center rounded-xl border border-blue-700 bg-white px-5 py-3 text-sm font-bold text-blue-700">← Return to dashboard</Link>
            <a href={storefrontUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white">View live webshop ↗</a>
          </div>
        </div>
      )}
      {message && <p role="status" className="mt-4 text-sm font-semibold text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
    </div>
  </main>;
}