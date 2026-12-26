"use client";

import { useEffect, useState } from "react";

type Template = {
  id: string; name: string; eyebrow: string; description: string;
  primary: string; accent: string; background: string; category: string;
};

const templates: Template[] = [
  { id: "electric", name: "Basic", eyebrow: "FREE / DEFAULT", description: "The Auto Vybe-inspired storefront: a bold campaign hero, clean white product cards, clear stock labels and your brand colours.", primary: "#000000", accent: "#000000", background: "#FFFFFF", category: "Free template · Included with every store" },
  { id: "impact", name: "Impact", eyebrow: "PAID / BOLD & EDITORIAL", description: "A premium campaign-led storefront with oversized headlines, dark panels, strong calls to action and punchy product cards.", primary: "#111111", accent: "#E8FF3B", background: "#F5F5F2", category: "One-time purchase · Fashion · Sneakers · Streetwear" },
  { id: "clean-commerce", name: "Clean Commerce", eyebrow: "PAID / PRODUCT FIRST", description: "A premium, spacious shopping experience with clear categories, generous product photography and easy-to-scan collections.", primary: "#193A35", accent: "#B6D9C8", background: "#F7FAF8", category: "One-time purchase · Electronics · Grocery · Everyday retail" },
  { id: "lifestyle", name: "Lifestyle", eyebrow: "PAID / IMMERSIVE", description: "A premium full-bleed visual story with a split campaign hero, editorial copy and curated product moments.", primary: "#263B32", accent: "#D7A76D", background: "#F3F0E8", category: "One-time purchase · Home · Fashion · Travel · Wellness" },
  { id: "atelier", name: "Atelier Premium", eyebrow: "PAID / LUXURY EDITORIAL", description: "A luxury storefront with an immersive split hero, refined typography, curated collections, premium product cards and an elegant brand story.", primary: "#171411", accent: "#B58A4A", background: "#FBF7F1", category: "One-time purchase · Beauty · Fashion · Lifestyle · Premium retail" },
];

function PreviewArt({ template }: { template: Template }) {
  const blocks = <div className="grid grid-cols-3 gap-1.5">
    <div className="h-12 rounded-sm" style={{ background: "linear-gradient(145deg,#d5b59a,#754d3d)" }} />
    <div className="h-12 rounded-sm" style={{ background: "linear-gradient(145deg,#d9e0d7,#738a7b)" }} />
    <div className="h-12 rounded-sm" style={{ background: "linear-gradient(145deg,#e5c8a6,#a76e4e)" }} />
  </div>;
  if (template.id === "atelier") return <div className="overflow-hidden bg-[#fbf7f1] text-[#171411]"><div className="h-3 bg-[#171411] text-center text-[6px] font-semibold tracking-widest text-white">✧ FREE DELIVERY IN THE GAMBIA ✧</div><div className="flex h-9 items-center justify-between border-b border-[#e7ded2] px-3"><b className="font-serif text-[10px] tracking-wide">YOUR BRAND</b><span className="text-[7px] tracking-widest">HOME　 PRODUCTS　 ABOUT　 ♡</span></div><div className="grid min-h-[145px] grid-cols-[1fr_.9fr] bg-[#eee2d4]"><div className="flex flex-col justify-center p-3"><span className="text-[6px] font-bold uppercase tracking-[.2em] text-[#9c7443]">THE PREMIUM EDIT</span><b className="mt-2 font-serif text-[21px] leading-[.98]">Natural beauty.<br/><i>Real confidence.</i></b><p className="mt-2 text-[7px] text-[#66594e]">Discover products selected with care.</p><span className="mt-3 w-fit bg-[#171411] px-3 py-2 text-[6px] font-bold tracking-widest text-white">SHOP NOW ↗</span></div><div className="m-2 bg-gradient-to-br from-[#cdb39c] via-[#98765f] to-[#e4d1bc]"/></div><div className="grid grid-cols-4 gap-1 border-y border-[#e7ded2] p-2 text-center text-[6px]"><span>FREE DELIVERY</span><span>SECURE PAYMENTS</span><span>SUPPORT</span><span>TRUSTED SELLER</span></div><div className="p-3"><b className="font-serif text-[12px]">Our Collections</b><div className="mt-2 grid grid-cols-3 gap-1.5">{["BEAUTY","STYLE","WELLNESS"].map((x,i)=><div key={x} className="flex h-12 items-end bg-gradient-to-br from-[#dfc8b5] to-[#8f715e] p-1 text-[6px] font-bold text-white">{x}</div>)}</div><b className="mt-3 block font-serif text-[12px]">Featured Products</b><div className="mt-2 grid grid-cols-3 gap-1.5">{blocks}</div></div><div className="bg-[#171411] p-3 font-serif text-[9px] text-[#f8eee2]">YOUR BRAND　 ·　 DISCOVER MORE</div></div>;
  if (template.id === "impact" || template.id === "electric") return <div className="grid min-h-[190px] grid-cols-[1.1fr_.9fr] overflow-hidden bg-[#111] text-white">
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
  if (template.id === "electric") return <div className="overflow-hidden" style={{background:template.background}}>
    <div className="relative min-h-[145px] overflow-hidden p-4 text-white" style={{background:`linear-gradient(115deg,${template.primary} 0%,${template.primary} 65%,${template.accent} 100%)`}}><span className="text-[7px] font-black tracking-[.2em]">HOT PICKS / RIGHT NOW</span><div className="mt-2 text-[27px] font-black uppercase leading-[.82] tracking-[-.05em]">LEVEL<br/>UP.</div><span className="mt-3 inline-block rounded-full px-3 py-1.5 text-[7px] font-black" style={{background:template.accent,color:template.primary}}>SHOP NOW ↗</span><div className="absolute -right-2 top-4 h-28 w-24 rotate-12 rounded-2xl border-4 border-white/50 shadow-xl" style={{background:`linear-gradient(135deg,${template.background},${template.accent})`}}/></div>
    <div className="grid grid-cols-3 gap-1.5 p-2">{["TECH","STYLE","BEAUTY"].map(x=><div key={x} className="rounded-lg px-1 py-3 text-center text-[7px] font-black text-white" style={{background:template.primary}}>{x}</div>)}</div>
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

type PreviewProduct = { id: string; name: string; price: number; images: string[] | null };

function MiniStorePreview({ template, selected, storeName, logo, products }: { template: Template; selected: boolean; storeName: string; logo: string; products: PreviewProduct[] }) {
  return <div className="relative overflow-hidden rounded-xl border border-black/10 bg-white shadow-inner">
    <div className="flex h-8 items-center justify-between px-3 text-[8px] font-semibold tracking-[.14em]" style={{background:template.background,color:template.primary}}>
      <span className="flex min-w-0 items-center gap-1.5 font-black tracking-[.08em]"><span className="grid h-5 w-5 shrink-0 place-items-center overflow-hidden rounded bg-white">{logo ? <img src={logo} alt="" className="h-full w-full object-contain"/> : <span className="text-[8px]">{storeName.slice(0,1).toUpperCase()}</span>}</span><span className="max-w-[95px] truncate">{storeName || "Your store"}</span></span><span>SHOP　 COLLECTION　 BAG</span>
    </div>
    <PreviewArt template={template}/>
    <div className="bg-white px-3 pb-3 pt-2">
      <div className="mb-2 flex items-center justify-between"><span className="text-[8px] font-black tracking-[.16em] text-slate-800">FEATURED PICKS</span><span className="text-[7px] text-slate-400">VIEW ALL →</span></div>
      <div className="grid grid-cols-3 gap-2">{[0,1,2].map((item) => { const product = products[item]; return <div key={product?.id ?? item} className="min-w-0"><div className={`h-12 overflow-hidden ${template.id==="impact"?"rounded-none":template.id==="clean-commerce"?"rounded-none border border-slate-200":template.id==="lifestyle"?"rounded-xl":"rounded-xl"} bg-slate-100`}>{product?.images?.[0] ? <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover"/> : <div className="h-full w-full" style={{background:["linear-gradient(145deg,#ead7c7,#a77961)","linear-gradient(145deg,#d9e1e0,#778e8a)","linear-gradient(145deg,#e8dfc9,#a79a75)"][item]}}/>}</div><div className="mt-1 truncate text-[7px] font-semibold text-slate-700">{product?.name ?? "Your product"}</div><div className="mt-1 text-[7px] font-black" style={{color:template.primary}}>{product ? Number(product.price).toFixed(2) : "Add products"}</div></div>; })}</div>
    </div>
    {selected && <span className="absolute right-2 top-2 rounded-full bg-blue-600 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-white shadow">Selected ✓</span>}
  </div>;
}

export function StoreBrandingForm({ storeId, storeName, products = [], initialTemplate, initialLogo, initialPrimaryColor, initialAccentColor, initialBackgroundColor, purchasedTemplates = [], redirectTo = "/dashboard/setup" } : {
  storeId: string; storeName: string; products?: PreviewProduct[]; initialTemplate: string; initialLogo: string | null; initialPrimaryColor?: string; initialAccentColor?: string; initialBackgroundColor?: string; purchasedTemplates?: string[]; redirectTo?: string;
}) {
  const legacy: Record<string, string> = { modern: "electric", minimal: "clean-commerce", classic: "lifestyle", bold: "impact" };
  const startingTemplate = legacy[initialTemplate] ?? initialTemplate;
  const [template, setTemplate] = useState(templates.some(item => item.id === startingTemplate) ? startingTemplate : "electric");
  const initialPalette = templates.find(item => item.id === startingTemplate) ?? templates[0];
  const [primaryColor, setPrimaryColor] = useState(initialPrimaryColor ?? initialPalette.primary);
  const [accentColor, setAccentColor] = useState(initialAccentColor ?? initialPalette.accent);
  const [backgroundColor, setBackgroundColor] = useState(initialBackgroundColor ?? initialPalette.background);
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState(initialLogo ?? "");
  const [busy, setBusy] = useState(false);
  const [purchaseBusy, setPurchaseBusy] = useState("");
  const [error, setError] = useState("");
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);

  // Existing logos should drive the palette too, not only logos uploaded during this edit.
  useEffect(() => {
    if (!initialLogo) return;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 96; canvas.height = 96;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, 96, 96);
        const pixels = context.getImageData(0, 0, 96, 96).data;
        const buckets = new Map<string, { count: number; r: number; g: number; b: number; saturation: number; brightness: number }>();
        for (let i = 0; i < pixels.length; i += 16) {
          if (pixels[i + 3] < 150) continue;
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          const max = Math.max(r,g,b), min = Math.min(r,g,b);
          const saturation = max === 0 ? 0 : (max-min)/max;
          const brightness = (r+g+b)/3;
          const key = [Math.round(r/24)*24,Math.round(g/24)*24,Math.round(b/24)*24].join(",");
          const item = buckets.get(key) ?? {count:0,r:0,g:0,b:0,saturation:0,brightness:0};
          item.count++; item.r+=r; item.g+=g; item.b+=b; item.saturation+=saturation; item.brightness+=brightness;
          buckets.set(key,item);
        }
        const colors = [...buckets.values()].map(v => ({...v, sat:v.saturation/v.count, bright:v.brightness/v.count, hex:"#"+[v.r/v.count,v.g/v.count,v.b/v.count].map(n=>Math.round(n).toString(16).padStart(2,"0")).join("")}));
        const vivid = colors.filter(v=>v.sat>.28 && v.bright>45 && v.bright<235).sort((a,b)=>(b.count*(b.sat+.15))-(a.count*(a.sat+.15)))[0];
        const dark = colors.filter(v=>v.bright<150).sort((a,b)=>(b.count*(1-b.bright/300))-(a.count*(1-a.bright/300)))[0];
        if (!vivid && !dark) return;
        const primary = vivid?.hex ?? dark?.hex ?? "#000000";
        setPrimaryColor(primary); setAccentColor(vivid?.hex ?? (startingTemplate === "atelier" ? "#B58A4A" : "#000000")); setBackgroundColor(startingTemplate === "atelier" ? "#FBF7F1" : "#FFFFFF");
      } catch { /* Keep the saved or template-default palette if the logo cannot be sampled. */ }
    };
    image.src = initialLogo;
  }, [initialLogo]);

  const selectedTemplate = templates.find(item => item.id === template) ?? templates[0];
  const active = { ...selectedTemplate, primary: primaryColor, accent: accentColor, background: backgroundColor };

  function chooseTemplate(nextTemplate: string) {
    const next = templates.find(item => item.id === nextTemplate);
    if (!next) return;
    if (nextTemplate !== "electric" && !purchasedTemplates.includes(nextTemplate)) { setError("Unlock this premium template with a one-time D250 payment first."); return; }
    // Template selection changes layout only. Preserve the merchant's brand palette.
    setTemplate(nextTemplate);
  }

  function chooseLogo(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Use a PNG, JPG or WebP image."); return; }
    if (file.size > 2 * 1024 * 1024) { setError("Logo must be 2 MB or smaller."); return; }
    setError("");
    setLogo(file);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    const image = new window.Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 96; canvas.height = 96;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, 96, 96);
        const pixels = context.getImageData(0, 0, 96, 96).data;
        const buckets = new Map<string, { count: number; r: number; g: number; b: number; saturation: number; brightness: number }>();
        for (let i = 0; i < pixels.length; i += 16) {
          const a = pixels[i + 3]; if (a < 150) continue;
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          const max = Math.max(r,g,b), min = Math.min(r,g,b);
          const saturation = max === 0 ? 0 : (max-min)/max;
          const brightness = (r+g+b)/3;
          const key = [Math.round(r/24)*24,Math.round(g/24)*24,Math.round(b/24)*24].join(",");
          const item = buckets.get(key) ?? {count:0,r:0,g:0,b:0,saturation:0,brightness:0};
          item.count++; item.r+=r; item.g+=g; item.b+=b; item.saturation+=saturation; item.brightness+=brightness;
          buckets.set(key,item);
        }
        const colors = [...buckets.values()].map(v => ({...v, sat:v.saturation/v.count, bright:v.brightness/v.count, hex:"#"+[v.r/v.count,v.g/v.count,v.b/v.count].map(n=>Math.round(n).toString(16).padStart(2,"0")).join("")}));
        const vivid = colors.filter(v=>v.sat>.28 && v.bright>45 && v.bright<235).sort((a,b)=>(b.count*(b.sat+.15))-(a.count*(a.sat+.15)))[0];
        const dark = colors.filter(v=>v.bright<150).sort((a,b)=>(b.count*(1-b.bright/300))-(a.count*(1-a.bright/300)))[0];
        const primary = vivid?.hex ?? dark?.hex ?? "#000000";
        const accent = vivid?.hex ?? (template === "atelier" ? "#B58A4A" : "#000000");
        setPrimaryColor(primary); setAccentColor(accent); setBackgroundColor(template === "atelier" ? "#FBF7F1" : "#fffdf9");
      } catch { /* Keep the selected template palette if the image cannot be sampled. */ }
    };
    image.src = objectUrl;
  }

  async function unlockTemplate(templateId: string) {
    setPurchaseBusy(templateId); setError("");
    try {
      const response = await fetch("/api/modem/template-checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeId, templateId }) });
      const body = await response.json();
      if (!response.ok || !body.paymentUrl) throw new Error(body.error ?? "Could not start template payment.");
      window.location.href = body.paymentUrl;
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not start template payment."); setPurchaseBusy(""); }
  }

  async function save() {
    if (template !== "electric" && !purchasedTemplates.includes(template)) { setError("Pay the one-time D250 fee to unlock this template."); return; }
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
      <p className="text-xs font-black uppercase tracking-[.22em] text-blue-700">Four original storefront systems</p><p className="mt-2 text-xs font-semibold text-slate-500">Previews use your store identity and up to three of your real products.</p>
      <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Choose the look that fits your business</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Every option changes the storefront composition—not just its colours. Preview the layout, campaign treatment and product presentation before choosing.</p>
      <div className="mt-5 flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-wider text-slate-400">Selected design</span><span className="rounded-full px-3 py-1 text-xs font-bold" style={{background:active.accent+"30",color:active.primary}}>{active.name}</span></div>
    </div>
    <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
      {templates.map(item => {
        const chosen = template === item.id;
        return <div key={item.id} role="button" tabIndex={0} onClick={() => chooseTemplate(item.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); chooseTemplate(item.id); } }} aria-pressed={chosen} className={"group relative cursor-pointer rounded-2xl border-2 p-2 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 " + (chosen ? "border-blue-600 bg-blue-50/40 shadow-lg shadow-blue-900/10" : "border-slate-200 bg-white hover:border-slate-400")}>
          <MiniStorePreview template={{ ...item, primary: primaryColor, accent: accentColor, background: backgroundColor }} selected={chosen} storeName={storeName} logo={preview} products={products}/>
          <button type="button" onClick={event => { event.stopPropagation(); setExpandedTemplate(item.id); }} className="absolute right-4 top-4 z-10 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[10px] font-black text-slate-800 shadow-md transition hover:bg-slate-900 hover:text-white">⤢ EXPAND</button>
          <div className="px-2 pb-2 pt-4"><span className="text-[9px] font-black uppercase tracking-[.2em]" style={{color:item.accent === "#E8FF3B" ? "#687700" : item.accent}}>{item.eyebrow}</span><div className="mt-1 flex items-center justify-between gap-2"><span className="text-base font-black text-slate-900">{item.name}</span><span className={"grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-black " + (chosen ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-transparent")}>✓</span></div><p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p><p className="mt-3 text-[9px] font-bold uppercase tracking-wider text-slate-400">{item.category}</p>{item.id !== "electric" && <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"><span className="text-xs font-bold text-slate-700">{purchasedTemplates.includes(item.id) ? "Unlocked for this store" : "D250 · one-time"}</span>{purchasedTemplates.includes(item.id) ? <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-black text-emerald-700">UNLOCKED</span> : <button type="button" disabled={!!purchaseBusy} onClick={event => { event.stopPropagation(); void unlockTemplate(item.id); }} className="rounded-lg bg-slate-950 px-3 py-2 text-[10px] font-black text-white disabled:opacity-50">{purchaseBusy === item.id ? "Opening…" : "Unlock template"}</button>}</div>}</div>
        </div>;
      })}
    </div>
    {expandedTemplate && (() => {
      const item = templates.find(value => value.id === expandedTemplate) ?? templates[0];
      const expanded = { ...item, primary: primaryColor, accent: accentColor, background: backgroundColor };
      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-8" role="dialog" aria-modal="true" aria-label={item.name + " storefront preview"} onMouseDown={event => { if (event.target === event.currentTarget) setExpandedTemplate(null); }}>
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/95 px-5 py-4 backdrop-blur">
              <div><p className="text-[10px] font-black uppercase tracking-[.2em] text-blue-700">Full-size concept preview</p><h3 className="text-xl font-black text-slate-950">{item.name}</h3></div>
              <button type="button" onClick={() => setExpandedTemplate(null)} className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xl font-bold text-slate-700 hover:bg-slate-200" aria-label="Close preview">×</button>
            </div>
            <div className="mx-auto max-w-4xl p-4 sm:p-8">
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-lg">
                <div className="flex items-center justify-between px-5 py-4" style={{background:expanded.background,color:expanded.primary}}>
                  <span className="flex items-center gap-3 font-black tracking-wide"><span className="grid h-9 w-9 place-items-center overflow-hidden rounded-lg bg-white">{preview ? <img src={preview} alt="" className="h-full w-full object-contain"/> : storeName.slice(0,1).toUpperCase()}</span>{storeName || "Your store"}</span>
                  <span className="hidden text-xs font-bold tracking-widest sm:block">SHOP　 COLLECTION　 ABOUT　 BAG</span><span className="text-xs font-bold sm:hidden">MENU　 BAG</span>
                </div>
                <div className="mx-auto max-w-3xl p-3 sm:p-6"><PreviewArt template={expanded}/></div>
                <div className="px-4 pb-6 sm:px-6">
                  <div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.2em]" style={{color:expanded.primary}}>Curated for you</p><h4 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">Featured products</h4></div><span className="text-xs font-bold text-slate-500">VIEW ALL →</span></div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
                    {[0,1,2].map(index => {
                      const product = products[index];
                      return <div key={product?.id ?? index} className="min-w-0">
                        <div className="aspect-square overflow-hidden rounded-xl bg-slate-100">{product?.images?.[0] ? <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover"/> : <div className="h-full w-full" style={{background:["linear-gradient(145deg,#ead7c7,#a77961)","linear-gradient(145deg,#d9e1e0,#778e8a)","linear-gradient(145deg,#e8dfc9,#a79a75)"][index]}}/>}</div>
                        <p className="mt-2 truncate text-sm font-semibold text-slate-800">{product?.name ?? "Your product"}</p>
                        <p className="mt-1 text-sm font-black" style={{color:expanded.primary}}>{product ? Number(product.price).toFixed(2) : "Add products"}</p>
                      </div>;
                    })}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">Concept preview using your store identity and available products.</p>
                <button type="button" onClick={() => { chooseTemplate(item.id); setExpandedTemplate(null); }} className="rounded-xl px-5 py-3 text-sm font-bold text-white" style={{background:expanded.primary}}>Choose {item.name}</button>
              </div>
            </div>
          </div>
        </div>
      );
    })()}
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
