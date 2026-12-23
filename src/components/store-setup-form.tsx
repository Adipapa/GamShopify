"use client";

import { useCallback, useEffect, useState } from "react";

type Store = { id: string; name: string; slug: string; description: string | null } | null;
const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "loquacious-jalebi-c4b90c.netlify.app";

export function StoreSetupForm({ initial }: { initial: Store }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(true);

  const save = useCallback(async (continueSetup = false) => {
    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    if (cleanName.length < 2 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cleanSlug) || cleanSlug.length < 3) return false;
    const response = await fetch("/api/store/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: cleanName, slug: cleanSlug, description, continueSetup })
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "Could not save store");
    setSaved(true);
    return true;
  }, [name, slug, description]);

  // Save each edit to the merchant's database record, not just this browser.
  useEffect(() => {
    setSaved(false);
    const timer = window.setTimeout(() => {
      save(false).catch((e) => setError(e instanceof Error ? e.message : "Autosave failed."));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [save]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const ok = await save(true);
      if (!ok) throw new Error("Enter a valid store name and web address.");
      window.location.href = "/dashboard/appearance";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save store details");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
      <label className="block text-sm font-bold">Store name
        <input required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" />
      </label>
      <label className="block text-sm font-bold">Store web address
        <div className="mt-2 flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
          <input required minLength={3} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={e => setSlug(e.target.value.toLowerCase())} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 font-normal" />
          <span className="break-all bg-slate-50 px-3 py-2 text-xs text-slate-600">https://{rootDomain}/shop/{slug || "your-store"}</span>
        </div>
        <p className="mt-2 text-xs font-normal text-slate-500">Your customers will visit this address to shop.</p>
      </label>
      <label className="block text-sm font-bold">What do you sell?
        <textarea rows={4} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Continue to choose a template"}</button>
        <span role="status" className="text-xs text-slate-500">{saved ? "All changes saved" : "Saving changes…"}</span>
      </div>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </form>
  );
}
