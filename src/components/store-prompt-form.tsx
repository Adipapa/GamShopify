"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, LoaderCircle, CheckCircle2, Circle, Check } from "lucide-react";

type Draft = Record<string, unknown>;
type SavedJob = {
  id: string; prompt: string; status: string; output: unknown; version: number | null;
  error: string | null; progressStage: string | null; progressMessage: string | null;
} | null;

const PROCESS_STEPS = [
  { id: "queued", label: "Request queued" },
  { id: "connecting", label: "Connecting to AI service" },
  { id: "analysing", label: "Analysing your business" },
  { id: "generating", label: "Building store structure and content" },
  { id: "validating", label: "Validating the draft" },
  { id: "saving", label: "Saving your draft" },
  { id: "completed", label: "Draft ready" }
] as const;

async function readJson(response: Response) {
  const text = await response.text();
  try { return JSON.parse(text) as Record<string, unknown>; }
  catch { throw new Error(`The server returned an unexpected response (HTTP ${response.status}). Please try again.`); }
}
function wait(ms: number) { return new Promise(resolve => setTimeout(resolve, ms)); }

export function StorePromptForm({
  storeId, isExisting = false, initialPrompt = "", initialJob = null
}: {
  storeId: string; isExisting?: boolean; initialPrompt?: string; initialJob?: SavedJob;
}) {
  const savedDraft = initialJob?.output && typeof initialJob.output === "object" ? initialJob.output as Draft : null;
  const [prompt, setPrompt] = useState(initialPrompt);
  const [busy, setBusy] = useState(Boolean(initialJob && !["completed", "failed"].includes(initialJob.status)));
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState(initialJob?.status === "failed" ? initialJob.error ?? "The previous generation failed. You can try again." : "");
  const [draft, setDraft] = useState<Draft | null>(savedDraft);
  const [version, setVersion] = useState<number | null>(initialJob?.version ?? null);
  const [applied, setApplied] = useState(false);
  const [progressStage, setProgressStage] = useState(initialJob?.progressStage ?? "queued");
  const [progressMessage, setProgressMessage] = useState(initialJob?.progressMessage ?? "Waiting to start");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Keep the unfinished business brief in the database while the merchant types.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetch("/api/store/progress", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      }).catch(() => {});
    }, 600);
    return () => window.clearTimeout(timer);
  }, [prompt]);

  // If the merchant left while AI was working, resume polling the same saved job.
  useEffect(() => {
    if (!initialJob || ["completed", "failed"].includes(initialJob.status)) return;
    let active = true;
    const jobId = initialJob.id;
    const startedAt = Date.now();
    async function resume() {
      setBusy(true);
      try {
        const deadline = Date.now() + 610_000;
        while (active && Date.now() < deadline) {
          await wait(2500);
          if (!active) return;
          setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
          const response = await fetch(`/api/ai/store-draft?jobId=${encodeURIComponent(jobId)}`, { cache: "no-store" });
          const body = await readJson(response);
          if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not resume store generation.");
          if (typeof body.progressStage === "string") setProgressStage(body.progressStage);
          if (typeof body.progressMessage === "string") setProgressMessage(body.progressMessage);
          if (body.status === "completed" && body.draft && typeof body.draft === "object") {
            setDraft(body.draft as Draft);
            setVersion(typeof body.version === "number" ? body.version : null);
            setProgressStage("completed");
            return;
          }
          if (body.status === "failed") throw new Error(typeof body.error === "string" ? body.error : "Store generation failed. Please try again.");
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not resume store generation.");
      } finally {
        if (active) setBusy(false);
      }
    }
    void resume();
    return () => { active = false; };
  }, [initialJob?.id, initialJob?.status]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setDraft(null); setVersion(null); setApplied(false);
    setProgressStage("queued"); setProgressMessage("Starting your request"); setElapsedSeconds(0);
    const startedAt = Date.now();
    try {
      const startResponse = await fetch("/api/ai/store-draft", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeId, prompt })
      });
      const startBody = await readJson(startResponse);
      if (!startResponse.ok) throw new Error(typeof startBody.error === "string" ? startBody.error : "Could not start store generation.");
      const jobId = typeof startBody.jobId === "string" ? startBody.jobId : "";
      if (!jobId) throw new Error("The server did not return a generation job ID.");

      const deadline = Date.now() + 610_000;
      while (Date.now() < deadline) {
        await wait(2500);
        setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
        const statusResponse = await fetch(`/api/ai/store-draft?jobId=${encodeURIComponent(jobId)}`, { method: "GET", cache: "no-store" });
        const statusBody = await readJson(statusResponse);
        if (!statusResponse.ok) throw new Error(typeof statusBody.error === "string" ? statusBody.error : "Could not check generation status.");
        if (typeof statusBody.progressStage === "string") setProgressStage(statusBody.progressStage);
        if (typeof statusBody.progressMessage === "string") setProgressMessage(statusBody.progressMessage);
        if (statusBody.status === "completed" && statusBody.draft && typeof statusBody.draft === "object") {
          setDraft(statusBody.draft as Draft);
          setVersion(typeof statusBody.version === "number" ? statusBody.version : null);
          return;
        }
        if (statusBody.status === "failed") throw new Error(typeof statusBody.error === "string" ? statusBody.error : "Store generation failed. Please try again.");
      }
      throw new Error("The 10-minute wait limit was reached. Your generation remains saved; return here to resume checking it.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  async function applyDraft() {
    if (!version) return;
    setApplying(true); setError("");
    try {
      const response = await fetch("/api/ai/apply-draft", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeId, versionNumber: version })
      });
      const body = await readJson(response);
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Could not apply draft.");
      setApplied(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not apply draft."); }
    finally { setApplying(false); }
  }

  const currentIndex = PROCESS_STEPS.findIndex(step => step.id === progressStage);
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, "0")}`;

  return (
    <div className="mt-8">
      <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <label htmlFor="brief" className="font-bold">Describe your business</label>
        <textarea id="brief" value={prompt} onChange={e => setPrompt(e.target.value)} minLength={20} maxLength={3000} required rows={7}
          placeholder="Example: I run a fashion boutique in Serrekunda selling women's clothing, shoes and handbags. I want a clean, modern store with warm colours..."
          className="mt-3 w-full resize-y rounded-2xl border border-slate-200 p-4 leading-7 outline-none focus:border-emerald-600" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">{prompt.length}/3000 characters · Saved automatically</span>
          <button disabled={busy || prompt.trim().length < 20} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white disabled:opacity-50">
            {busy ? <><LoaderCircle className="mr-2 inline animate-spin" size={16}/>{isExisting ? "Updating your site…" : "Building your store…"}</> : <><Sparkles className="mr-2 inline" size={16}/>{isExisting ? "Generate site update" : "Generate my store"}</>}
          </button>
        </div>
      </form>

      {busy && <section role="status" aria-live="polite" className="mt-5 rounded-2xl border border-emerald-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-bold">{isExisting ? "Preparing your site update" : "Creating your store"}</div><div className="text-sm tabular-nums text-slate-500">{elapsedLabel} elapsed · 10:00 limit</div></div>
        <p className="mt-2 text-sm text-slate-600">{progressMessage}</p>
        <ol className="mt-5 space-y-3">{PROCESS_STEPS.map((step, index) => {
          const done = progressStage === "completed" || (currentIndex >= 0 && index < currentIndex);
          const active = step.id === progressStage;
          return <li key={step.id} className="flex items-center gap-3 text-sm">{done ? <Check className="text-emerald-600" size={18}/> : active ? <LoaderCircle className="animate-spin text-emerald-700" size={18}/> : <Circle className="text-slate-300" size={18}/>}<span className={active ? "font-semibold text-slate-900" : done ? "text-emerald-700" : "text-slate-400"}>{step.label}</span></li>;
        })}</ol>
        <p className="mt-4 text-xs text-slate-400">Your generation continues in the background. You can leave and return to this page to resume.</p>
      </section>}

      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
      {draft && <section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-6">
        <div className="text-sm font-bold text-emerald-700">DRAFT CREATED — NOT PUBLISHED</div>
        <h2 className="mt-2 text-2xl font-black">{String(draft.storeName)}</h2>
        <p className="mt-2 text-slate-600">{String(draft.tagline)}</p>
        <p className="mt-4 text-sm leading-6 text-slate-600">{String(draft.description)}</p>
        <div className="mt-5"><div className="font-bold">Suggested page sections</div><ul className="mt-2 list-inside list-disc text-sm text-slate-600">{((draft.sections as {type:string;heading?:string}[]) ?? []).map((section,index)=><li key={index}>{section.heading || section.type.replaceAll("_"," ")}</li>)}</ul></div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={applyDraft} disabled={applying || applied || !version} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{applied ? <><CheckCircle2 className="mr-2 inline" size={16}/>Applied to store</> : applying ? "Applying…" : "Use this design"}</button>
          {applied && <Link href="/dashboard/publish" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold">Continue to publish</Link>}
        </div>
        <details className="mt-5"><summary className="cursor-pointer text-sm font-bold">View structured draft data</summary><pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-100">{JSON.stringify(draft,null,2)}</pre></details>
      </section>}
    </div>
  );
}
