"use client";

import { useState } from "react";

type Template = {
  id: string; name: string; eyebrow: string; description: string;
  primary: string; accent: string; background: string; category: string;
};

const templates: Template[] = [
  { id: "impact", name: "Impact", eyebrow: "BOLD / HIGH CONTRAST", description: "A dramatic, campaign-led storefront with oversized headlines, dark panels, strong calls to action and punchy product cards.", primary: "#111111", accent: "#E8FF3B", background: "#F5F5F2", category: "Fashion · Sneakers · Streetwear" },
  { id: "clean-commerce", name: "Clean Commerce", eyebrow: "BRIGHT / PRODUCT FIRST", description: "A calm, spacious shopping experience with clear categories, generous product photography and easy-to-scan collections.", primary: "#193A35", accent: "#B6D9C8", background: "#F7FAF8", category: "Electronics · Grocery · Everyday retail" },
  { id: "lifestyle", name: "Lifestyle", eyebrow: "IMMERSIVE / CAMPAIGN", description: "A full-bleed visual story with a split campaign hero, editorial copy and curated product moments.", primary: "#263B32", accent: "#D7A76D", background: "#F3F0E8", category: "Home · Fashion · Travel · Wellness" },
  { id: "electric", name: "Electric", eyebrow: "ENERGETIC / PLAYFUL", description: "A vivid, fast-moving layout with colour-blocked categories, bold promotions and highly visible product actions.", primary: "#3513A6", accent: "#FF6B35", background: "#F7F3FF", category: "Tech · Gaming · Beauty · Youth brands" },
  { id: "mosaic", name: "Mosaic", eyebrow: "ASYMMETRIC / DISCOVERY", description: "A magazine-like grid mixing feature stories, category tiles, product rows and promotional blocks.", primary: "#24344A", accent: "#E6A84A", background: "#F4F5F7", category: "Multi-category · Lifestyle · Home" },
  { id: "atelier", name: "Atelier", eyebrow: "EDITORIAL / REFINED", description: "A warm, elegant boutique with refined typography, framed imagery, quiet navigation and curated collections.", primary: "#49313A", accent: "#C6A27E", background: "#FBF6F0", category: "Beauty · Jewellery · Boutique · Premium goods" }
];

function PreviewArt({ template }: { template: Template }) {
  const blocks = <div className="grid grid-cols-3 gap-1.5">
    <div className="h-12 rounded-sm" style={{ background: "linear-gradient(145deg,#d5b59a,#754d3d)" }} />
    <div className="h-12 rounded-sm" style={{ background: "linear-gradient(145deg,#d9e0d7,#738a7b)" }} />
    <div className="h-12 rounded-sm" style={{ background: "linear-gradient(145deg,#e5c8a6,#a76e4e)" }} />
  </div>;
  if (template.id === "impact") return <div className="grid min-h-[190px] grid-cols-[1.1fr_.9fr] overflow-hidden bg-[#111] text-white">
    <div className="flex flex-col justify-center p-4 sm:p-5"><span className="text-[7px] font-black tracking-[.25em]" style={{color:template.accent}}>DROP 01 / NEW ARRIVAL</span><div className="mt-3 text-[27px] font-black uppercase leading-[.82] tracking-[-.07em] sm:text-[34px]">MAKE<br/>NOISE.</div><span className="mt-4 w-fit px-3 py-2 text-[7px] font-black uppercase tracking-widest text-black" style={{background:template.accent}}>SHOP THE DROP ↗</span></div>
    <div className="relative overflow-hidden" style={{background:"linear-gradient(145deg,#555,#171717 58%,#b1a38d)"}}><div className="absolute -right-5 top-5 h-36 w-24 rotate-12 rounded-[40%] border-[12px] border-white/20 bg-gradient-to-b from-stone-300 to-stone-700 shadow-2xl"/><div className="absolute bottom-3 left-3 text-[8px] font-black tracking-widest">01 / 06</div></div>
  </div>;
  if (template.id === "clean-commerce") return <div className="min-h-[190px] bg-white p-3">
    <div className="grid grid-cols-[.9fr_1.1fr] gap-2"><div className="flex flex-col justify-center"><span className="text-[7px] font-bold tracking-[.2em]" style={{color:template.primary}}>GOOD THINGS, DAILY</span><div className="mt-2 text-[19px] font-semibold leading-[1.02] text-slate-800">Find your<br/>everyday.</div><p className="mt-2 text-[8px] text-slate-500">Thoughtful picks. Easy shopping.</p><span className="mt-3 w-fit rounded-full px-3 py-1.5 text-[7px] font-bold text-white" style={{background:template.primary}}>Browse products</span></div><div className="grid grid-cols-2 gap-1"><div className="rounded-lg" style={{background:"linear-gradient(145deg,#e9d9c5,#a5b8a7)"}}/><div className="mt-4 rounded-lg" style={{background:"linear-gradient(145deg,#dce4ed,#9caec1)"}}/></div></div>
    <div className="mt-4 flex items-center justify-between"><b className="text-[9px] text-slate-800">Shop by category</b><span className="text-[7px] text-slate-400">VIEW ALL →</span></div><div className="mt-2 grid grid-cols-4 gap-1.5">{["HOME","TECH","STYLE","MORE"].map((x,i)=><div key={x} className="rounded-md px-1 py-2 text-center text-[6px] font-bold" style={{background:["#edf3ef","#eef2f7","#f7f0e8","#f2eff8"][i],color:template.primary}}>{x}</div>)}</div>
  </div>;
  if (template.id === "lifestyle") return <div className="overflow-hidden bg-[#eee9df]">
    <div className="relative min-h-[150px] overflow-hidden p-4 text-white" style={{background:"linear-gradient(105deg,rgba(23,45,36,.88),rgba(23,45,36,.12)),linear-gradient(145deg,#b8a18a,#526e5d 55%,#d6c5aa)"}}><div className="max-w-[58%]"><span className="text-[7px] font-bold tracking-[.2em] text-white/80">THE SLOW LIVING EDIT</span><div className="mt-2 font-serif text-[22px] leading-[.98]">Live well.<br/><i>Feel more.</i></div><span className="mt-3 inline-block border border-white/80 px-3 py-1.5 text-[7px] tracking-widest">EXPLORE THE STORY</span></div><div className="absolute bottom-3 right-3 h-20 w-16 rounded-t-full border-4 border-white/30 bg-gradient-to-b from-amber-100/60 to-emerald-950/50"/></div>
    <div className="grid grid-cols-2 gap-2 p-3"><div className="h-14 rounded-md" style={{background:"linear-gradient(135deg,#c8b59d,#7c8b73)"}}/><div className="flex flex-col justify-center"><span className="text-[7px] tracking-widest text-amber-800">MADE FOR MOMENTS</span><b className="mt-1 font-serif text-[12px] text-slate-800">The weekend edit</b></div></div>
  </div>;
  if (template.id === "electric") return <div className="overflow-hidden bg-[#f7f3ff]">
    <div className="relative min-h-[145px] overflow-hidden p-4 text-white" style={{background:"linear-gradient(115deg,#3513a6 0%,#5425d5 60%,#ff6b35 100%)"}}><span className="text-[7px] font-black tracking-[.2em]">HOT PICKS / RIGHT NOW</span><div className="mt-2 text-[27px] font-black uppercase leading-[.82] tracking-[-.05em]">LEVEL<br/>UP.</div><span className="mt-3 inline-block rounded-full bg-[#ffdf4d] px-3 py-1.5 text-[7px] font-black text-[#25106d]">SHOP NOW ↗</span><div className="absolute -right-2 top-4 h-28 w-24 rotate-12 rounded-2xl border-4 border-white/50 bg-gradient-to-br from-cyan-200 via-violet-400 to-fuchsia-600 shadow-xl"/></div>
    <div className="grid grid-cols-3 gap-1.5 p-2">{["TECH","STYLE","BEAUTY"].map((x,i)=><div key={x} className="rounded-lg px-1 py-3 text-center text-[7px] font-black text-white" style={{background:["#3513a6","#ff6b35","#ed3e8a"][i]}}>{x}</div>)}</div>
  </div>;
  if (template.id === "mosaic") return <div className="bg-[#f4f5f7] p-2.5">
    <div className="grid h-[155px] grid-cols-5 grid-rows-3 gap-1.5"><div className="col-span-3 row-span-2 flex items-end rounded-md p-2 text-white" style={{background:"linear-gradient(145deg,#7f93a7,#24344a)"}}><span className="text-[14px] font-black leading-none">FIND<br/>YOUR<br/>NEXT.</span></div><div className="col-span-2 row-span-2 rounded-md" style={{background:"linear-gradient(145deg,#e6c9a3,#a76c4c)"}}/><div className="col-span-2 rounded-md" style={{background:"linear-gradient(145deg,#c9d5d0,#718b82)"}}/><div className="col-span-3 flex items-center rounded-md px-2 text-[7px] font-black tracking-widest text-white" style={{background:template.primary}}>DISCOVER THE COLLECTION ↗</div></div>
    <div className="mt-2 flex items-center justify-between"><b className="text-[9px] text-slate-800">A little of everything</b><span className="text-[7px] text-slate-400">EXPLORE</span></div>{blocks}
  </div>;
  return <div className="bg-[#fbf6f0] p-3">
    <div className="border p-2" style={{borderColor:template.accent}}><div className="grid min-h-[155px] grid-cols-[1fr_1fr] bg-[#f6eee5]"><div className="flex flex-col items-center justify-center px-2 text-center"><span className="text-[6px] tracking-[.25em]" style={{color:template.accent}}>THE ATELIER EDIT</span><div className="mt-2 font-serif text-[19px] leading-[1.02]" style={{color:template.primary}}>Beauty in<br/><i>the details.</i></div><span className="mt-3 border px-3 py-1.5 text-[6px] tracking-widest" style={{borderColor:template.accent,color:template.primary}}>DISCOVER</span></div><div className="m-1.5" style={{background:"linear-gradient(145deg,#dfc8b5,#9c7866 55%,#e8d9c7)"}}/></div></div>
    <div className="py-3 text-center"><span className="font-serif text-[11px]" style={{color:template.primary}}>Selected with intention</span><div className="mx-auto mt-1 h-px w-9" style={{background:template.accent}}/></div>{blocks}
  </div>;
}

function MiniStorePreview({ template, selected }: { template: Template; selected: boolean }) {
  return <div className="relative overflow-hidden rounded-xl border border-black/10 bg-white shadow-inner">
    <div className="flex h-8 items-center justify-between px-3 text-[8px] font-semibold tracking-[.14em]" style={{background:template.background,color:template.primary}}>
      <span className="font-black tracking-[.18em]">YOUR BRAND</span><span>SHOP　 COLLECTION　 BAG</span>
    </div>
    <PreviewArt template={template}/>
    <div className="bg-white px-3 pb-3 pt-2">
      <div className="mb-2 flex items-center justify-between"><span className="text-[8px] font-black tracking-[.16em] text-slate-800">FEATURED PICKS</span><span className="text-[7px] text-slate-400">VIEW ALL →</span></div>
      {template.id === "impact" ? <div className="grid grid-cols-2 gap-2">{[0,1].map(item=><div key={item} className="bg-[#171717] p-1.5"><div className="h-20" style={{background:["linear-gradient(145deg,#555,#171717 58%,#b1a38d)","linear-gradient(145deg,#777,#222 58%,#c3b8a7)"][item]}}/><div className="mt-2 h-1.5 w-4/5 bg-white/70"/><div className="mt-1 h-1 w-2/5" style={{background:template.accent}}/></div>)}</div> : template.id === "clean-commerce" ? <div className="grid grid-cols-4 gap-2">{[0,1,2,3].map(item=><div key={item}><div className="aspect-[3/4] rounded-sm" style={{background:["#e8e3d9","#dce5e2","#e5e8ed","#eee4d8"][item]}}/><div className="mt-1 h-1 w-4/5 rounded bg-slate-300"/><div className="mt-1 h-1 w-2/5 rounded" style={{background:template.accent}}/></div>)}</div> : template.id === "lifestyle" ? <div className="grid grid-cols-2 gap-2"><div className="col-span-2 grid grid-cols-[1.3fr_.7fr] gap-2"><div className="h-20" style={{background:"linear-gradient(145deg,#b8a18a,#526e5d 55%,#d6c5aa)"}}/><div className="flex flex-col justify-center"><div className="h-1.5 w-full bg-slate-300"/><div className="mt-2 h-1 w-2/3 bg-slate-300"/></div></div><div className="h-14" style={{background:"#c8b59d"}}/><div className="h-14" style={{background:"#7c8b73"}}/></div> : template.id === "electric" ? <div className="grid grid-cols-3 gap-2">{[0,1,2].map((item)=><div key={item}><div className="aspect-square rounded-xl" style={{background:["linear-gradient(145deg,#b6e4ff,#5425d5)","linear-gradient(145deg,#ffcfad,#ff6b35)","linear-gradient(145deg,#f4b8e5,#8d3bd1)"][item]}}/><div className="mt-1 h-1 w-4/5 rounded bg-slate-300"/></div>)}</div> : template.id === "mosaic" ? <div className="grid grid-cols-4 grid-rows-2 gap-1.5"><div className="col-span-2 row-span-2 h-24" style={{background:"linear-gradient(145deg,#7f93a7,#24344a)"}}/><div className="h-11" style={{background:"linear-gradient(145deg,#e6c9a3,#a76c4c)"}}/><div className="h-11" style={{background:"linear-gradient(145deg,#c9d5d0,#718b82)"}}/><div className="col-span-2 h-10" style={{background:template.primary}}/></div> : <div className="grid grid-cols-3 gap-2">{[0,1,2].map((item)=><div key={item} className="border p-1" style={{borderColor:template.accent}}><div className="aspect-[3/4]" style={{background:["linear-gradient(145deg,#ead7c7,#a77961)","linear-gradient(145deg,#d9e1e0,#778e8a)","linear-gradient(145deg,#e8dfc9,#a79a75)"][item]}}/><div className="mx-auto mt-1 h-1 w-4/5 bg-slate-300"/></div>)}</div>}
    </div>
    {selected && <span className="absolute right-2 top-2 rounded-full bg-blue-600 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-white shadow">Selected ✓</span>}
  </div>;
}

export function StoreBrandingForm({ storeId, initialTemplate, initialLogo, initialPrimaryColor, initialAccentColor, initialBackgroundColor, redirectTo = "/dashboard/setup" }: {
  storeId: string; initialTemplate: string; initialLogo: string | null; initialPrimaryColor?: string; initialAccentColor?: string; initialBackgroundColor?: string; redirectTo?: string;
}) {
  const legacy: Record<string, string> = { modern: "lifestyle", minimal: "clean-commerce", classic: "atelier", bold: "impact" };
  const startingTemplate = legacy[initialTemplate] ?? initialTemplate;
  const [template, setTemplate] = useState(templates.some(item => item.id === startingTemplate) ? startingTemplate : "lifestyle");
  const initialPalette = templates.find(item => item.id === startingTemplate) ?? templates[0];
  const [primaryColor, setPrimaryColor] = useState(initialPrimaryColor ?? initialPalette.primary);
  const [accentColor, setAccentColor] = useState(initialAccentColor ?? initialPalette.accent);
  const [backgroundColor, setBackgroundColor] = useState(initialBackgroundColor ?? initialPalette.background);
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState(initialLogo ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedTemplate = templates.find(item => item.id === template) ?? templates[0];
  const active = { ...selectedTemplate, primary: primaryColor, accent: accentColor, background: backgroundColor };

  function chooseTemplate(nextTemplate: string) {
    const next = templates.find(item => item.id === nextTemplate);
    if (!next) return;
    setTemplate(nextTemplate);
    setPrimaryColor(next.primary);
    setAccentColor(next.accent);
    setBackgroundColor(next.background);
  }

  function chooseLogo(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Use a PNG, JPG or WebP image."); return; }
    if (file.size > 2 * 1024 * 1024) { setError("Logo must be 2 MB or smaller."); return; }
    setError("");
    setLogo(file);
    setPreview(URL.createObjectURL(file));
  }

  async function save() {
    setBusy(true); setError("");
    try {
      const data = new FormData();
      data.set("storeId", storeId);
      data.set("template", template);
      data.set("primaryColor", primaryColor);
      data.set("accentColor", accentColor);
      data.set("backgroundColor", backgroundColor);
      if (logo) data.set("logo", logo);
      const response = await fetch("/api/store/branding", { method: "POST", body: data });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save branding.");
      window.location.href = redirectTo;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save branding.");
      setBusy(false);
    }
  }

  return <section className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-slate-50 p-6 sm:p-8">
      <p className="text-xs font-black uppercase tracking-[.22em] text-blue-700">Six original storefront systems</p>
      <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Choose the look that fits your business</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Every option changes the storefront composition—not just its colours. Preview the layout, campaign treatment and product presentation before choosing.</p>
      <div className="mt-5 flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-wider text-slate-400">Selected design</span><span className="rounded-full px-3 py-1 text-xs font-bold" style={{background:active.accent+"30",color:active.primary}}>{active.name}</span></div>
    </div>
    <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
      {templates.map(item => {
        const chosen = template === item.id;
        return <button key={item.id} type="button" onClick={() => chooseTemplate(item.id)} aria-pressed={chosen} className={"group relative rounded-2xl border-2 p-2 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 " + (chosen ? "border-blue-600 bg-blue-50/40 shadow-lg shadow-blue-900/10" : "border-slate-200 bg-white hover:border-slate-400")}>
          <MiniStorePreview template={chosen ? active : item} selected={chosen}/>
          <div className="px-2 pb-2 pt-4"><span className="text-[9px] font-black uppercase tracking-[.2em]" style={{color:item.accent === "#E8FF3B" ? "#687700" : item.accent}}>{item.eyebrow}</span><div className="mt-1 flex items-center justify-between gap-2"><span className="text-base font-black text-slate-900">{item.name}</span><span className={"grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-black " + (chosen ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-transparent")}>✓</span></div><p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p><p className="mt-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">{item.category}</p></div>
        </button>;
      })}
    </div>
    <div className="mx-4 mb-6 rounded-2xl border p-4 sm:mx-6 sm:p-5" style={{borderColor:active.accent+"88",background:active.background}}>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[.2em]" style={{color:active.primary}}>Your chosen direction</p><h3 className="mt-1 text-lg font-black" style={{color:active.primary}}>{active.name}</h3><p className="mt-1 text-xs" style={{color:active.primary}}>Your colours will be applied to the live storefront, product pages and checkout.</p></div><div className="flex gap-1.5">{[primaryColor,accentColor,backgroundColor].map(color=><span key={color} className="h-7 w-7 rounded-full border border-black/10 shadow-sm" style={{background:color}}/>)}</div></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[{label:"Primary colour",value:primaryColor,set:setPrimaryColor},{label:"Accent colour",value:accentColor,set:setAccentColor},{label:"Background",value:backgroundColor,set:setBackgroundColor}].map(colour=><label key={colour.label} className="flex items-center gap-3 rounded-xl border border-black/10 bg-white/70 p-3 text-xs font-bold text-slate-700"><input type="color" aria-label={colour.label} value={colour.value} onChange={event=>colour.set(event.target.value)} className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"/><span>{colour.label}<span className="mt-1 block font-mono text-[10px] font-normal text-slate-500">{colour.value.toUpperCase()}</span></span></label>)}
      </div>
    </div>
    <div className="border-t border-slate-100 p-6 sm:p-8">
      <h3 className="font-bold">Store logo</h3><p className="mt-1 text-sm text-slate-500">Upload a square or horizontal PNG, JPG or WebP logo (maximum 2 MB).</p>
      <div className="mt-4 flex flex-wrap items-center gap-4"><div className="grid h-20 w-32 place-items-center overflow-hidden rounded-xl border bg-slate-50">{preview ? <img src={preview} alt="Store logo preview" className="max-h-full max-w-full object-contain"/> : <span className="text-xs text-slate-400">Logo preview</span>}</div><label className="cursor-pointer rounded-xl border px-4 py-2.5 text-sm font-semibold">Choose logo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={event => chooseLogo(event.target.files?.[0])}/></label>{logo && <span className="text-xs text-slate-500">{logo.name}</span>}</div>
      <button type="button" disabled={busy} onClick={save} className="mt-6 w-full rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50 sm:w-auto" style={{background:active.primary}}>{busy ? "Saving your design…" : "Use this design & continue"}</button>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
    </div>
  </section>;
}
