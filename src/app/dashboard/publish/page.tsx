"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CurrentStore = { id: string; slug: string; name: string; status: string } | null;
const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "earnest-sherbet-5479e1.netlify.app";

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
      setStore({ ...store, status: "published" });
      setMessage("Your webshop is now live.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publish failed.");
    } finally {
      setBusy(false);
    }
  }

  const storefrontUrl = store ? `https://${rootDomain}/store/${store.slug}` : "";

  return <main className="mx-auto max-w-2xl px-6 py-12">
    <Link href="/dashboard/preview" className="text-sm font-bold text-emerald-700">← Back to preview</Link>
    <h1 className="mt-7 text-3xl font-black">Publish your webshop</h1>
    <p className="mt-3 leading-7 text-slate-600">Your template and products are ready. Publish your store when you are happy with how it looks. You can continue editing after it goes live.</p>
    <div className="mt-8 rounded-2xl border bg-white p-6">
      <div className="font-bold">Your customer-facing store address</div>
      {store ? <a href={storefrontUrl} target="_blank" rel="noreferrer" className="mt-2 block break-all text-sm font-semibold text-emerald-700 underline">{storefrontUrl}</a> : <p className="mt-2 text-sm text-slate-500">Loading store details…</p>}
      <p className="mt-4 text-sm text-slate-600">Status: <span className="font-bold capitalize">{store?.status ?? "Loading"}</span></p>
      <button disabled={!store || busy || store.status === "published"} onClick={publish} className="mt-6 rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white disabled:opacity-40">
        {busy ? "Publishing…" : store?.status === "published" ? "Already published" : "Publish webshop"}
      </button>
      {store?.status === "published" && <a href={storefrontUrl} target="_blank" rel="noreferrer" className="mt-4 block text-sm font-bold text-emerald-700 underline">Open live webshop ↗</a>}
      {message && <p role="status" className="mt-4 text-sm text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
    </div>
  </main>;
}
