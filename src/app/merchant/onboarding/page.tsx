"use client";
import { useState } from "react";
import type { StoreDraft } from "@/lib/ai/store-schema";
import { useRouter } from "next/navigation";
import { Sparkles, WandSparkles, CheckCircle2 } from "lucide-react";

function toSlug(value:string){return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50);}

export default function OnboardingPage(){
  const router=useRouter();
  const [business,setBusiness]=useState("");
  const [businessName,setBusinessName]=useState("");
  const [storeName,setStoreName]=useState("");
  const [slug,setSlug]=useState("");
  const [draft,setDraft]=useState<StoreDraft|null>(null);
  const [busy,setBusy]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  async function createDraft(){
    setBusy(true);setError("");
    try{
      const res=await fetch("/api/ai/generate-store",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:business})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not create draft.");
      setDraft(data.draft);setStoreName(data.draft.storeName);setSlug(toSlug(data.draft.storeName));
      if(!businessName)setBusinessName(data.draft.storeName);
    }catch(e){setError(e instanceof Error?e.message:"Something went wrong.");}
    finally{setBusy(false);}
  }
  async function saveStore(){
    setSaving(true);setError("");
    try{
      const res=await fetch("/api/merchant/setup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        businessName,storeName,slug,country:"GM",currency:"GMD",
        config:{tagline:draft.tagline,description:draft.description,category:draft.category,theme:draft.theme,sections:draft.sections,products:draft.products}
      })});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not save your store.");
      router.push("/merchant/store?created=1");router.refresh();
    }catch(e){setError(e instanceof Error?e.message:"Could not save your store.");}
    finally{setSaving(false);}
  }
  return <div className="mx-auto max-w-3xl">
    <p className="text-sm font-semibold text-blue-600">STEP 1 OF 3</p>
    <h1 className="mt-2 text-3xl font-bold">Tell us about your business</h1>
    <p className="mt-3 leading-7 text-slate-600">Write naturally. Tell us what you sell, who your customers are and the look you want. AI creates a draft for you to review.</p>
    <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-6">
      <label className="block text-sm font-semibold">Describe your business
        <textarea value={business} onChange={e=>setBusiness(e.target.value)} rows={6} maxLength={4000} placeholder="I run a clothing boutique in Brikama. I sell modest fashion, dresses and shoes. I want a clean, modern store..." className="mt-2 w-full rounded-xl border border-slate-300 p-4 outline-none focus:border-blue-500"/>
      </label>
      <div className="mt-3 flex flex-wrap gap-2">{["Fashion boutique","Beauty and cosmetics","Electronics shop"].map(x=><button key={x} onClick={()=>setBusiness(x+" in The Gambia. I want a professional online store with a welcoming design.")} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600 hover:bg-blue-50">{x}</button>)}</div>
      <button disabled={busy||business.trim().length<12} onClick={createDraft} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"><WandSparkles size={17}/>{busy?"Creating your draft…":"Generate my store draft"}</button>
    </div>
    {draft&&<div className="mt-6 rounded-2xl border border-emerald-200 bg-white p-6">
      <div className="flex items-center gap-2 text-emerald-700"><Sparkles size={18}/><span className="font-semibold">Your AI draft is ready to review</span></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Business name<input value={businessName} onChange={e=>setBusinessName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"/></label>
        <label className="block text-sm font-semibold">Store name<input value={storeName} onChange={e=>{setStoreName(e.target.value);setSlug(toSlug(e.target.value));}} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"/></label>
      </div>
      <label className="mt-4 block text-sm font-semibold">Your store address<span className="mt-2 flex items-center rounded-xl border border-slate-300 px-4 py-3 font-normal text-slate-600"><input value={slug} onChange={e=>setSlug(toSlug(e.target.value))} className="min-w-0 flex-1 outline-none"/><span className="text-xs text-slate-400">.gamshopify.com</span></span></label>
      <h2 className="mt-6 text-xl font-bold">{draft.tagline}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{draft.description}</p>
      <p className="mt-4 text-xs text-slate-500">{draft.sections.length} suggested sections · {draft.products.length} suggested products. Prices and stock are not invented.</p>
      <button disabled={saving||!businessName.trim()||!storeName.trim()||slug.length<2} onClick={saveStore} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"><CheckCircle2 size={17}/>{saving?"Saving your store…":"Save and continue"}</button>
      <p className="mt-3 text-xs text-slate-500">Your store will be saved as a draft. You can review and publish it later.</p>
    </div>}
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
  </div>;
}