"use client";

import { useState } from "react";
import Link from "next/link";
import { Storefront } from "@/components/storefront";

type Product = { id: string; slug: string; name: string; description: string | null; price: number; images: string[] | null; stock_quantity: number; attributes?: unknown };
type CollectionGroup = { id: string; name: string; description?: string; image?: string; productIds: string[] };
type ContentSection = { type: string; heading?: string; subheading?: string; body?: string; items?: string[]; itemImages?: string[]; productIds?: string[]; groups?: CollectionGroup[]; [key: string]: unknown };
type Store = { id: string; name: string; slug: string; description: string | null; currency: string; theme: unknown; content: unknown; logo_url: string | null };
const baseSections = [
  { id: "header", label: "Header & navigation", detail: "Store name and brand identity" },
  { id: "hero", label: "Hero section", detail: "Main headline and introduction" },
  { id: "products", label: "Product collection", detail: "Manage products customers see" },
  { id: "footer", label: "Footer", detail: "Store footer" }
];

export function StorePreviewEditor({ initialStore, products }: { initialStore: Store; products: Product[] }) {
  const initialTheme = (initialStore.theme && typeof initialStore.theme === "object" ? initialStore.theme : {}) as Record<string, string>;
  const initialContent = (initialStore.content && typeof initialStore.content === "object" ? initialStore.content : {}) as { sections?: ContentSection[]; heroImage?: string };
  const [store, setStore] = useState(initialStore);
  const [name, setName] = useState(initialStore.name);
  const [description, setDescription] = useState(initialStore.description ?? "");
  const [primaryColor, setPrimaryColor] = useState(initialTheme.primaryColor ?? "#0755e8");
  const [accentColor, setAccentColor] = useState(initialTheme.accentColor ?? "#ff9f1c");
  const [backgroundColor, setBackgroundColor] = useState(initialTheme.backgroundColor ?? "#FFFFFF");
  const [atelierHeaderStyle, setAtelierHeaderStyle] = useState(initialTheme.atelierHeaderStyle ?? "editorial");
  const [atelierFooterStyle, setAtelierFooterStyle] = useState(initialTheme.atelierFooterStyle ?? "dark");
  const [atelierCardStyle, setAtelierCardStyle] = useState(initialTheme.atelierCardStyle ?? "editorial");
  const [atelierReviewStyle, setAtelierReviewStyle] = useState(initialTheme.atelierReviewStyle ?? "stars");
  const [contentSections, setContentSections] = useState<ContentSection[]>(initialContent.sections ?? []);
  const [heroImage, setHeroImage] = useState(initialContent.heroImage ?? "");
  const [uploadingHero, setUploadingHero] = useState(false);
  const [selected, setSelected] = useState("hero");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const dynamicSections = contentSections.map((section, index) => ({ id: "content-" + index, label: section.heading || section.type.replaceAll("_", " "), detail: "Generated page section" }));
  const previewContent = store.content && typeof store.content === "object" ? store.content as Record<string, unknown> : {};
  const isPremiumTemplate = ["impact", "clean-commerce", "lifestyle", "atelier"].includes(String(initialTheme.template ?? ""));
  const previewStore = {
    ...store, name, description,
    theme: { ...initialTheme, primaryColor, accentColor, backgroundColor, atelierHeaderStyle, atelierFooterStyle, atelierCardStyle, atelierReviewStyle },
    content: { ...previewContent, sections: contentSections, heroImage }
  };

  async function save() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/store/preview-update", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: store.id, name, description, primaryColor, accentColor, backgroundColor, atelierHeaderStyle, atelierFooterStyle, atelierCardStyle, atelierReviewStyle, contentSections, heroImage: heroImage || null })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save changes.");
      setStore({ ...store, name, description, theme: { ...initialTheme, primaryColor, accentColor, backgroundColor, atelierHeaderStyle, atelierFooterStyle, atelierCardStyle, atelierReviewStyle }, content: { ...previewContent, sections: contentSections, heroImage: heroImage || null } });
      setMessage("Changes saved. Your storefront is updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save changes."); }
    finally { setBusy(false); }
  }

  async function uploadImage(file: File | undefined, onUploaded: (url: string) => void, label: string) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Use JPG, PNG, WebP or AVIF images up to 5 MB."); return;
    }
    setUploadingHero(true); setError(""); setMessage("");
    try {
      const form = new FormData(); form.set("storeId", store.id); form.set("image", file);
      const response = await fetch("/api/store/hero-image", { method: "POST", body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not upload image.");
      onUploaded(body.url); setMessage(label + " uploaded. Save changes to publish it to your storefront.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not upload image."); }
    finally { setUploadingHero(false); }
  }
  function uploadHero(file?: File) { return uploadImage(file, setHeroImage, "Hero image"); }
  function updateSectionItemImage(itemIndex: number, url: string) {
    setContentSections(current => current.map((section, index) => index !== currentContentIndex ? section : { ...section, itemImages: Array.from({ length: Math.max(section.items?.length ?? 0, itemIndex + 1) }, (_, i) => i === itemIndex ? url : section.itemImages?.[i] ?? "") }));
  }
  function updateCollectionGroupImage(groupId: string, url: string) {
    setContentSections(current => current.map((section, index) => index !== currentContentIndex ? section : { ...section, groups: (section.groups ?? []).map(group => group.id === groupId ? { ...group, image: url } : group) }));
  }

  const currentContentIndex = selected.startsWith("content-") ? Number(selected.slice(8)) : -1;
  const currentContentSection = currentContentIndex >= 0 ? contentSections[currentContentIndex] : undefined;
  function updateSection(field: "heading" | "subheading" | "body", value: string) {
    setContentSections(current => current.map((section, index) => index === currentContentIndex ? { ...section, [field]: value } : section));
  }
  function addSection(type: string) {
    const defaults: Record<string, ContentSection> = {
      collections: { type, heading: "Shop by collection", subheading: "Explore our popular collections.", items: ["New arrivals", "Best sellers", "Everyday essentials"], itemImages: [] },
      product_collections: { type, heading: "Shop our collections", subheading: "Curated edits, selected for you.", groups: [{ id: "new-arrivals", name: "New Arrivals", description: "Fresh additions to the store.", productIds: [] }, { id: "best-sellers", name: "Best Sellers", description: "Customer favourites.", productIds: [] }, { id: "special-picks", name: "Special Picks", description: "A selection worth exploring.", productIds: [] }] },
      hot_sales: { type, heading: "Hot sales", subheading: "Popular picks customers are loving.", productIds: products.slice(0, 4).map(product => product.id) },
      featured_products: { type, heading: "Featured products", subheading: "A hand-picked selection from our store.", productIds: products.slice(0, 4).map(product => product.id) },
      categories: { type, heading: "Browse categories", subheading: "Find what you are looking for.", items: ["Fashion", "Accessories", "New arrivals"], itemImages: [] },
      promo: { type, heading: "Special offers", subheading: "Discover something special.", body: "Explore our latest products and offers." },
      image_banner: { type, heading: "Discover more", subheading: "Find your next favourite.", body: "Explore the collection and shop with us." },
      text: { type, heading: "About our store", subheading: "A little more about us.", body: "Tell customers what makes your store special." }
    };
    const next = [...contentSections, defaults[type] ?? { type, heading: "New section" }];
    setContentSections(next);
    setSelected("content-" + (next.length - 1));
  }
  function removeSection() {
    if (currentContentIndex < 0) return;
    setContentSections(current => current.filter((_, index) => index !== currentContentIndex));
    setSelected("hero");
  }
  function moveSection(direction: -1 | 1) {
    const target = currentContentIndex + direction;
    if (currentContentIndex < 0 || target < 0 || target >= contentSections.length) return;
    const next = [...contentSections];
    [next[currentContentIndex], next[target]] = [next[target], next[currentContentIndex]];
    setContentSections(next);
    setSelected("content-" + target);
  }
  function updateItems(value: string) {
    setContentSections(current => current.map((section, index) => index === currentContentIndex ? { ...section, items: value.split(",").map(item => item.trim()).filter(Boolean).slice(0, 6) } : section));
  }
  function updateCollectionGroup(groupId: string, field: "name" | "description", value: string) {
    setContentSections(current => current.map((section, index) => index !== currentContentIndex ? section : { ...section, groups: (section.groups ?? []).map(group => group.id === groupId ? { ...group, [field]: value } : group) }));
  }
  function toggleCollectionProduct(groupId: string, productId: string, checked: boolean) {
    setContentSections(current => current.map((section, index) => index !== currentContentIndex ? section : { ...section, groups: (section.groups ?? []).map(group => group.id !== groupId ? group : { ...group, productIds: checked ? [...new Set([...group.productIds, productId])] : group.productIds.filter(id => id !== productId) }) }));
  }
  function addCollectionGroup() {
    setContentSections(current => current.map((section, index) => index !== currentContentIndex ? section : { ...section, groups: [...(section.groups ?? []), { id: "collection-" + Date.now(), name: "New collection", description: "", productIds: [] }] }));
  }
  function removeCollectionGroup(groupId: string) {
    setContentSections(current => current.map((section, index) => index !== currentContentIndex ? section : { ...section, groups: (section.groups ?? []).filter(group => group.id !== groupId) }));
  }
  function toggleSectionProduct(productId: string, checked: boolean) {
    setContentSections(current => current.map((section, index) => {
      if (index !== currentContentIndex) return section;
      const selectedIds = Array.isArray(section.productIds) ? section.productIds : products.slice(0, 4).map(product => product.id);
      return { ...section, productIds: checked ? [...selectedIds, productId] : selectedIds.filter(id => id !== productId) };
    }));
  }

  return <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div><p className="text-sm font-bold">Live storefront preview</p><p className="text-xs text-slate-500">Click an area to select it for editing.</p></div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">Preview mode</span>
      </div>
      <div className="bg-slate-100 p-2 sm:p-4"><div className="mx-auto max-w-5xl overflow-hidden rounded-xl bg-white shadow">
        <Storefront store={previewStore} products={products} editorMode selectedSection={selected} onSelectSection={setSelected} />
      </div></div>
    </section>
    {isPremiumTemplate && <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-blue-700">Store editor</p>
      <h2 className="mt-1 text-xl font-black">Choose what to edit</h2>
      <div className="mt-4 rounded-xl border border-dashed border-blue-200 bg-blue-50/50 p-3">
        <p className="text-xs font-black uppercase tracking-wider text-blue-800">Add a storefront section</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[["product_collections","Product collections"],["collections","Shop by category"],["hot_sales","Hot sales"],["featured_products","Featured products"],["categories","Categories"],["promo","Promotion banner"],["image_banner","Image banner"],["text","Text / About"]].map(([type,label])=><button key={type} type="button" onClick={()=>addSection(type)} className="rounded-lg border border-blue-100 bg-white px-2 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-700">+ {label}</button>)}
        </div>
      </div>
      <div className="mt-4 space-y-2">{[...baseSections, ...dynamicSections].map(section => <button key={section.id} type="button" onClick={() => setSelected(section.id)} aria-pressed={selected === section.id} className="w-full rounded-xl border border-slate-200 p-3 text-left hover:border-blue-300"><span className="block text-sm font-bold capitalize">{section.label}</span><span className="mt-1 block text-xs text-slate-500">{section.detail}</span></button>)}</div>
      {(selected === "header" || selected === "hero") && <div className="mt-5 space-y-4">
        <label className="block text-sm font-semibold">Store name<input value={name} onChange={event => setName(event.target.value)} maxLength={80} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Store introduction<textarea value={description} onChange={event => setDescription(event.target.value)} maxLength={500} rows={5} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label>
        <Link href="/dashboard/appearance" className="inline-block text-sm font-bold text-emerald-700 underline">Change logo or template</Link>
      </div>}
      {selected === "header" && String(initialTheme.template)==="atelier" && <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-sm font-bold">Header layout</p><label className="mt-3 block text-sm font-semibold">Navigation style<select value={atelierHeaderStyle} onChange={event=>setAtelierHeaderStyle(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3 font-normal"><option value="editorial">Editorial — brand left, navigation centred</option><option value="centered">Spacious — larger logo and header spacing</option><option value="compact">Compact — reduced header height</option></select></label></div>}
      {selected === "hero" && <div className="mt-5 space-y-3">
        <p className="text-sm font-bold">Hero image</p>
        <div className="overflow-hidden rounded-xl border bg-slate-50">
          {heroImage ? <img src={heroImage} alt="Store hero preview" className="h-36 w-full object-cover" /> : <div className="grid h-28 place-items-center text-xs text-slate-400">No hero image selected</div>}
        </div>
        <label className="block cursor-pointer rounded-xl border px-4 py-3 text-center text-sm font-bold">{uploadingHero ? "Uploading…" : "Upload hero image"}<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" disabled={uploadingHero} onChange={event => uploadHero(event.target.files?.[0])} /></label>
        {heroImage && <button type="button" onClick={() => setHeroImage("")} className="text-sm font-semibold text-rose-600">Remove hero image</button>}
        <p className="text-xs leading-5 text-slate-500">Use a wide, high-quality image. Maximum 5 MB. The selected template controls how it is displayed.</p>
      </div>}
      {currentContentSection && <div className="mt-5 space-y-4">
        <p className="text-sm font-bold">Edit selected section</p>
        <label className="block text-sm font-semibold">Heading<input value={currentContentSection.heading ?? ""} onChange={event => updateSection("heading", event.target.value)} maxLength={120} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Subheading<input value={currentContentSection.subheading ?? ""} onChange={event => updateSection("subheading", event.target.value)} maxLength={240} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label>
        <label className="block text-sm font-semibold">Text<textarea rows={4} value={currentContentSection.body ?? ""} onChange={event => updateSection("body", event.target.value)} maxLength={1200} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label>
        {Array.isArray(currentContentSection.items) && <div className="space-y-3"><label className="block text-sm font-semibold">Collection / category names<textarea rows={3} value={currentContentSection.items.join(", ")} onChange={event=>updateItems(event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" /><span className="mt-1 block text-xs font-normal text-slate-500">Separate names with commas (up to 6).</span></label><div className="space-y-3"><p className="text-xs font-bold uppercase tracking-wide text-slate-600">Section images</p>{currentContentSection.items.slice(0,6).map((item,itemIndex)=><div key={itemIndex} className="flex items-center gap-3 rounded-xl border p-2"><div className="h-16 w-14 shrink-0 overflow-hidden bg-slate-100">{currentContentSection.itemImages?.[itemIndex] ? <img src={currentContentSection.itemImages[itemIndex]} alt={item+" preview"} className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center text-[9px] text-slate-400">No image</div>}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{item || "Untitled category"}</p><label className="mt-1 inline-block cursor-pointer text-xs font-bold text-blue-700 underline">{uploadingHero ? "Uploading…" : "Choose image"}<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" disabled={uploadingHero} onChange={event=>uploadImage(event.target.files?.[0],url=>updateSectionItemImage(itemIndex,url),item+" image")}/></label>{currentContentSection.itemImages?.[itemIndex] && <button type="button" onClick={()=>updateSectionItemImage(itemIndex,"")} className="ml-3 text-xs text-rose-600">Remove</button>}</div></div>)}</div></div>}
        {currentContentSection.type === "product_collections" && <div className="space-y-4">
          <div className="flex items-center justify-between gap-2"><div><p className="text-sm font-semibold">Your named collections</p><p className="mt-1 text-xs font-normal text-slate-500">Name each collection and choose the products customers will see.</p></div><button type="button" onClick={addCollectionGroup} className="shrink-0 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white">+ Add collection</button></div>
          {(currentContentSection.groups ?? []).map(group => <div key={group.id} className="space-y-3 rounded-xl border border-slate-200 p-3">
            <div className="flex items-start gap-2"><label className="min-w-0 flex-1 text-xs font-semibold">Collection name<input value={group.name} onChange={event=>updateCollectionGroup(group.id,"name",event.target.value)} maxLength={60} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal"/></label><button type="button" onClick={()=>removeCollectionGroup(group.id)} aria-label={"Remove "+group.name} className="mt-5 rounded-lg border border-rose-200 px-2.5 py-2 text-xs font-bold text-rose-600">Remove</button></div>
            <label className="block text-xs font-semibold">Short description<input value={group.description ?? ""} onChange={event=>updateCollectionGroup(group.id,"description",event.target.value)} maxLength={140} placeholder="A short introduction" className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal"/></label>
            <div className="flex items-center gap-3 rounded-lg border p-2"><div className="h-16 w-20 shrink-0 overflow-hidden bg-slate-100">{group.image ? <img src={group.image} alt={group.name+" collection"} className="h-full w-full object-cover"/> : <span className="grid h-full place-items-center text-[9px] text-slate-400">No image</span>}</div><div><p className="text-xs font-semibold">Collection image</p><label className="mt-1 inline-block cursor-pointer text-xs font-bold text-blue-700 underline">{uploadingHero ? "Uploading…" : "Upload / replace image"}<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" disabled={uploadingHero} onChange={event=>uploadImage(event.target.files?.[0],url=>updateCollectionGroupImage(group.id,url),group.name+" image")}/></label>{group.image && <button type="button" onClick={()=>updateCollectionGroupImage(group.id,"")} className="ml-3 text-xs text-rose-600">Remove</button>}</div></div>
            <p className="text-xs font-semibold text-slate-600">Select products ({group.productIds.length} selected)</p>
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg bg-slate-50 p-2">{products.length ? products.map(product=><label key={product.id} className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-white"><input type="checkbox" checked={group.productIds.includes(product.id)} onChange={event=>toggleCollectionProduct(group.id,product.id,event.target.checked)} className="h-4 w-4"/>{product.images?.[0] ? <img src={product.images[0]} alt="" className="h-9 w-9 rounded-md object-cover"/> : <span className="h-9 w-9 rounded-md bg-slate-200"/>}<span className="min-w-0 flex-1 truncate text-xs font-medium">{product.name}</span><span className="text-xs text-slate-500">{store.currency} {Number(product.price).toLocaleString()}</span></label>) : <p className="p-3 text-xs text-slate-500">Add products to your store first.</p>}</div>
          </div>)}
          {!(currentContentSection.groups ?? []).length && <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Add a collection to get started.</p>}
        </div>}
        {["featured_products", "hot_sales"].includes(currentContentSection.type) && <div className="space-y-3"><div><p className="text-sm font-semibold">Choose products to display</p><p className="mt-1 text-xs font-normal text-slate-500">Select the exact products for this section. Your choices are saved with the storefront.</p></div><div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border p-2">{products.length ? products.map(product => { const selectedIds = Array.isArray(currentContentSection.productIds) ? currentContentSection.productIds : products.slice(0, 4).map(item => item.id); const checked = selectedIds.includes(product.id); return <label key={product.id} className="flex cursor-pointer items-center gap-3 rounded-lg p-2 transition hover:bg-slate-50"><input type="checkbox" checked={checked} onChange={event => toggleSectionProduct(product.id, event.target.checked)} className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600"/>{product.images?.[0] ? <img src={product.images[0]} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover"/> : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-[9px] text-slate-400">No image</span>}<span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{product.name}</span><span className="block text-xs font-normal text-slate-500">{store.currency} {Number(product.price).toLocaleString()}</span></span></label>; }) : <p className="p-4 text-center text-xs text-slate-500">Add products to your store to feature them here.</p>}</div><p className="text-xs font-semibold text-blue-700">{(Array.isArray(currentContentSection.productIds) ? currentContentSection.productIds : products.slice(0, 4).map(product => product.id)).length} products selected</p></div>}
        <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>moveSection(-1)} disabled={currentContentIndex===0} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-30">Move up</button><button type="button" onClick={()=>moveSection(1)} disabled={currentContentIndex===contentSections.length-1} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-30">Move down</button><button type="button" onClick={removeSection} className="ml-auto rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600">Remove section</button></div>
      </div>}
      {selected === "products" && <div className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4"><p className="font-bold">Product collection</p><p className="mt-1 text-slate-600">{products.length} products currently appear in this preview.</p>{String(initialTheme.template)==="atelier" && <><label className="block text-sm font-semibold">Product card design<select value={atelierCardStyle} onChange={event=>setAtelierCardStyle(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3 font-normal"><option value="editorial">Editorial — large photography, refined type</option><option value="framed">Framed — fine borders and defined cards</option><option value="minimal">Minimal — open layout, no card frame</option></select></label><label className="block text-sm font-semibold">Customer review display<select value={atelierReviewStyle} onChange={event=>setAtelierReviewStyle(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3 font-normal"><option value="stars">Editorial stars and review count</option><option value="pill">Branded review badge</option><option value="minimal">Minimal rating line</option></select></label></>}<Link href="/dashboard/products" className="mt-3 inline-block font-bold text-emerald-700 underline">Manage products</Link></div>}
      {selected === "footer" && <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4"><p className="text-sm font-bold">Footer design</p>{String(initialTheme.template)==="atelier" ? <label className="block text-sm font-semibold">Footer colour treatment<select value={atelierFooterStyle} onChange={event=>setAtelierFooterStyle(event.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3 font-normal"><option value="dark">Luxury dark</option><option value="brand">Use my primary brand colour</option><option value="light">Light editorial</option></select></label> : <p className="text-sm text-slate-600">The footer shows your store details, navigation and social links.</p>}</div>}
      <div className="mt-5 border-t pt-5"><p className="text-sm font-bold">Brand colours</p><div className="mt-3 grid grid-cols-3 gap-2">
        {[{ label: "Primary", value: primaryColor, set: setPrimaryColor }, { label: "Accent", value: accentColor, set: setAccentColor }, { label: "Background", value: backgroundColor, set: setBackgroundColor }].map(colour => <label key={colour.label} className="text-xs text-slate-500">{colour.label}<input aria-label={colour.label + " colour"} type="color" value={colour.value} onChange={event => colour.set(event.target.value)} className="mt-2 h-10 w-full cursor-pointer rounded-lg border p-1" /></label>)}
      </div></div>
      <button type="button" disabled={busy} onClick={save} className="mt-6 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button>
      {message && <p role="status" className="mt-3 text-sm text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
      <Link href="/dashboard/publish" className="mt-4 block text-center text-sm font-bold text-emerald-700 underline">Review publishing options</Link>
</aside>}
  </div>;
}
