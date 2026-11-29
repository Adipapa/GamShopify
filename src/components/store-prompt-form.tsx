"use client";
import { useState } from "react";
import Link from "next/link";
import { Sparkles, LoaderCircle, CheckCircle2 } from "lucide-react";

export function StorePromptForm({ storeId }: { storeId: string }) {
  const [prompt,setPrompt] = useState("");
  const [busy,setBusy] = useState(false);
  const [applying,setApplying] = useState(false);
  const [error,setError] = useState("");
  const [draft,setDraft] = useState<Record<string, unknown> | null>(null);
  const [version,setVersion] = useState<number | null>(null);
  const [applied,setApplied] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setDraft(null); setApplied(false);
    try {
      const response = await fetch("/api/ai/store-draft",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,prompt})});
      const body = await response.json();
      if(!response.ok) throw new Error(body.error ?? "Could not generate your store.");
      setDraft(body.draft); setVersion(body.version);
    } catch(e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  async function applyDraft() {
    if(!version)return;setApplying(true);setError("");
    try {const response=await fetch("/api/ai/apply-draft",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,versionNumber:version})});const body=await response.json();if(!response.ok)throw new Error(body.error??"Could not apply draft.");setApplied(true);}
    catch(e){setError(e instanceof Error?e.message:"Could not apply draft.");}finally{setApplying(false);}
  }
  return <div className="mt-8"><form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><label htmlFor="brief" className="font-bold">Describe your business</label><textarea id="brief" value={prompt} onChange={e=>setPrompt(e.target.value)} minLength={20} maxLength={3000} required rows={7} placeholder="Example: I run a fashion boutique in Serrekunda selling women's clothing, shoes and handbags. I want a clean, modern store with warm colours..." className="mt-3 w-full resize-y rounded-2xl border border-slate-200 p-4 leading-7 outline-none focus:border-emerald-600"/><div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-slate-400">{prompt.length}/3000 characters</span><button disabled={busy || prompt.trim().length<20} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white disabled:opacity-50">{busy?<><LoaderCircle className="mr-2 inline animate-spin" size={16}/>Creating draft…</>:<><Sparkles className="mr-2 inline" size={16}/>Generate my store</>}</button></div></form>{error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}{draft&&<section className="mt-6 rounded-2xl border border-emerald-200 bg-white p-6"><div className="text-sm font-bold text-emerald-700">DRAFT CREATED — NOT PUBLISHED</div><h2 className="mt-2 text-2xl font-black">{String(draft.storeName)}</h2><p className="mt-2 text-slate-600">{String(draft.tagline)}</p><p className="mt-4 text-sm leading-6 text-slate-600">{String(draft.description)}</p><div className="mt-5"><div className="font-bold">Suggested page sections</div><ul className="mt-2 list-inside list-disc text-sm text-slate-600">{(draft.sections as {type:string;heading?:string}[]).map((s,i)=><li key={i}>{s.heading || s.type.replaceAll("_"," ")}</li>)}</ul></div><div className="mt-6 flex flex-wrap gap-3"><button onClick={applyDraft} disabled={applying||applied} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{applied?<><CheckCircle2 className="mr-2 inline" size={16}/>Applied to store</>:applying?"Applying…":"Use this design"}</button>{applied&&<Link href="/dashboard/publish" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold">Review and publish</Link>}</div><details className="mt-5"><summary className="cursor-pointer text-sm font-bold">View structured draft data</summary><pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-emerald-100">{JSON.stringify(draft,null,2)}</pre></details></section>}</div>;
}