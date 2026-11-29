"use client";
import { useEffect, useState } from "react";

type Product = { id: string; slug: string; name: string; description: string | null; price: number; images: string[] | null; stock_quantity: number; attributes?: unknown };
type Store = { id: string; name: string; slug: string; description: string | null; currency: string; theme: unknown; content: unknown; logo_url: string | null };
type ContentSection = { type: string; heading?: string; subheading?: string; body?: string };
type StoreContent = { tagline?: string; navigation?: { label: string; href: string }[]; sections?: ContentSection[] };
function hasProductSizes(attributes: unknown) {
  if (!attributes || typeof attributes !== "object") return false;
  const sizes = (attributes as { sizes?: unknown }).sizes;
  return Array.isArray(sizes) && sizes.length > 0;
}

export function Storefront({ store, products, editorMode = false, selectedSection, onSelectSection }: {
  store: Store; products: Product[]; editorMode?: boolean; selectedSection?: string; onSelectSection?: (section: string) => void;
}) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const selected = products.filter(product => !hasProductSizes(product.attributes) && (cart[product.id] ?? 0) > 0);
  const total = selected.reduce((sum, product) => sum + Number(product.price) * (cart[product.id] ?? 0), 0);
  const theme = (store.theme && typeof store.theme === "object" ? store.theme : {}) as { primaryColor?: string; accentColor?: string; backgroundColor?: string };
  const primary = theme.primaryColor || "#047857"; const accent = theme.accentColor || "#F59E0B"; const background = theme.backgroundColor || "#FFFFFF";
  const content = (store.content && typeof store.content === "object" ? store.content : {}) as StoreContent;
  const extraSections = (content.sections ?? []).filter(section => !["hero", "featured_products"].includes(section.type));
  const heroSlides = products.flatMap(product => (product.images ?? []).filter(Boolean).map(image => ({
    image, name: product.name, description: product.description || "Explore this product in our collection."
  }))).filter((slide, index, all) => all.findIndex(item => item.image === slide.image) === index);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = window.setInterval(() => setActiveHeroSlide(current => (current + 1) % heroSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);
  const heroSlideIndex = heroSlides.length ? activeHeroSlide % heroSlides.length : 0;
  const money = (amount: number) => new Intl.NumberFormat("en-GM", { style: "currency", currency: store.currency }).format(amount);
  const selectedClass = (section: string) => editorMode && selectedSection === section ? "outline outline-4 outline-amber-400 outline-offset-[-4px]" : "";

  async function checkout(event: React.FormEvent) {
    event.preventDefault(); if (editorMode) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/public/orders", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: store.id, customerName: name, customerPhone: phone, address, fulfillmentMethod: method, items: selected.map(product => ({ productId: product.id, quantity: cart[product.id] })) }) });
      const body = await response.json(); if (!response.ok) throw new Error(body.error ?? "Could not place order");
      setMessage("Order " + body.orderNumber + " received. The shop will contact you to confirm.");
      setCart({}); setName(""); setPhone(""); setAddress("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not place order."); }
    finally { setBusy(false); }
  }
  const nav = content.navigation?.length ? content.navigation : [{ label: "Home", href: "#top" }, { label: "Shop", href: "#products" }, { label: "Contact", href: "#footer" }];
  return <main className="min-h-screen" style={{ backgroundColor: background }}>
    <div className="px-5 py-2 text-center text-xs font-semibold text-white" style={{ backgroundColor: primary }}>Welcome to {store.name}</div>
    <header onClick={editorMode ? () => onSelectSection?.("header") : undefined} className={`border-b border-slate-100 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("header")}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <div className="flex min-w-0 items-center gap-3 text-xl font-black">{store.logo_url && <img src={store.logo_url} alt={store.name + " logo"} className="h-10 max-w-36 object-contain" />}<span className="truncate">{store.name}</span></div>
        <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">{nav.slice(0, 5).map(item => <a key={item.label} href={item.href.startsWith("#") ? item.href : "#products"}>{item.label}</a>)}</nav>
        <a href="#cart" className="shrink-0 rounded-full px-4 py-2 text-sm font-bold text-white" style={{ backgroundColor: primary }}>Cart ({selected.reduce((sum, product) => sum + cart[product.id], 0)})</a>
      </div>
    </header>
    <section id="top" onClick={editorMode ? () => onSelectSection?.("hero") : undefined} className={`relative isolate min-h-[420px] overflow-hidden bg-slate-900 px-5 py-16 text-white sm:min-h-[520px] sm:py-24 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("hero")}`}>
      {heroSlides.length > 0 && <img key={heroSlides[heroSlideIndex]?.image} src={heroSlides[heroSlideIndex]?.image} alt={heroSlides[heroSlideIndex]?.name ?? store.name} className="absolute inset-0 -z-20 h-full w-full object-cover" />}
      <div className="absolute inset-0 -z-10" style={{ background: heroSlides.length ? "linear-gradient(90deg, rgba(2,6,23,.88), rgba(2,6,23,.42))" : primary }} />
      <div className="mx-auto flex min-h-[300px] max-w-6xl flex-col justify-center sm:min-h-[360px]">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-white/80">{heroSlides.length ? "Featured product" : "Welcome to"}</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-black tracking-tight sm:text-6xl">{heroSlides[heroSlideIndex]?.name ?? store.name}</h1>
        <p className="mt-4 max-w-2xl text-sm font-bold uppercase tracking-widest text-white/80">{content.tagline ?? "Discover something you will love"}</p>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-white/90">{heroSlides[heroSlideIndex]?.description ?? store.description ?? "Explore our products and place your order online."}</p>
        <a href="#products" onClick={event => event.stopPropagation()} className="mt-8 inline-flex w-fit rounded-full bg-white px-6 py-3 text-sm font-bold" style={{ color: primary }}>Shop collection</a>
      </div>
      {heroSlides.length > 1 && <div className="absolute bottom-6 right-5 z-10 flex items-center gap-3 sm:right-10">
        <button type="button" aria-label="Previous featured product" onClick={event => { event.stopPropagation(); setActiveHeroSlide(current => (current - 1 + heroSlides.length) % heroSlides.length); }} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-black/30 text-xl text-white">‹</button>
        <span className="text-xs font-bold text-white">{heroSlideIndex + 1} / {heroSlides.length}</span>
        <button type="button" aria-label="Next featured product" onClick={event => { event.stopPropagation(); setActiveHeroSlide(current => (current + 1) % heroSlides.length); }} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-black/30 text-xl text-white">›</button>
      </div>}
    </section>
    {extraSections.map((section, index) => <section key={index} onClick={editorMode ? () => onSelectSection?.("content-" + index) : undefined} className={`mx-auto max-w-6xl px-5 py-10 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("content-" + index)}`}>
      {section.type === "categories" ? <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3"><h2 className="text-2xl font-black">{section.heading ?? "Explore our collections"}</h2><p className="mt-2 text-slate-500">{section.subheading ?? ""}</p></div>
        {["Collection one", "Collection two", "Collection three"].map((label, i) => <div key={label} className="rounded-2xl p-6 text-lg font-bold text-white" style={{ backgroundColor: i === 1 ? accent : primary }}>{label}</div>)}
      </div> : <div className="rounded-3xl p-8 sm:p-12" style={{ backgroundColor: section.type === "image_banner" ? primary : "#F8FAFC", color: section.type === "image_banner" ? "white" : "#0F172A" }}>
        <h2 className="text-2xl font-black sm:text-3xl">{section.heading ?? "More from " + store.name}</h2>
        {section.subheading && <p className="mt-3 text-lg">{section.subheading}</p>}
        {section.body && <p className="mt-4 max-w-3xl leading-7 opacity-80">{section.body}</p>}
      </div>}
    </section>)}
    <section id="products" onClick={editorMode ? () => onSelectSection?.("products") : undefined} className={`mx-auto max-w-6xl px-3 py-9 sm:px-5 sm:py-14 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("products")}`}>
      <div className="flex flex-wrap items-end justify-between gap-3 px-1 sm:px-0"><div><p className="text-xs font-bold uppercase tracking-widest" style={{ color: accent }}>The collection</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Shop our products</h2><p className="mt-1 text-sm text-slate-500 sm:mt-2 sm:text-base">Choose what you would like to order.</p></div><span className="text-xs text-slate-500 sm:text-sm">{products.length} products</span></div>
      {products.length ? <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 lg:grid-cols-3">{products.map(product => <article key={product.id} className="min-w-0 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm sm:rounded-2xl sm:border-slate-200">
        <a href={"/shop/"+store.slug+"/"+product.slug} aria-label={"View "+product.name} className="block bg-slate-50">
          {product.images?.[0] ? <img src={product.images[0]} alt={product.name} loading="lazy" className="aspect-square w-full object-cover" /> : <div className="grid aspect-square place-items-center bg-slate-100 text-xs text-slate-400 sm:text-sm">Product photo</div>}
        </a>
        <div className="p-2.5 sm:p-5">
          <a href={"/shop/"+store.slug+"/"+product.slug} className="line-clamp-2 min-h-10 text-sm font-bold leading-5 hover:text-emerald-700 sm:min-h-0 sm:text-base sm:font-extrabold">{product.name}</a>
          <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-2 sm:mt-4">
            <span className="text-base font-black leading-tight sm:text-lg" style={{ color: accent }}>{money(Number(product.price))}</span>
            {hasProductSizes(product.attributes) ? <a href={"/shop/"+store.slug+"/"+product.slug} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-white sm:rounded-full sm:px-4 sm:py-2 sm:text-sm" style={{backgroundColor:primary}}>Choose size</a> : <div className="flex items-center gap-2">
              {(cart[product.id] ?? 0) > 0 && <><button type="button" aria-label={"Remove one "+product.name} disabled={editorMode} onClick={() => setCart(current => ({ ...current, [product.id]: Math.max(0, (current[product.id] ?? 0) - 1) }))} className="grid h-7 w-7 place-items-center rounded-full border text-sm disabled:opacity-30 sm:h-9 sm:w-9">−</button><span className="w-3 text-center text-xs font-bold sm:w-4 sm:text-sm">{cart[product.id]}</span></>}
              <button type="button" aria-label={"Add "+product.name+" to cart"} disabled={editorMode || product.stock_quantity <= 0} onClick={() => setCart(current => ({ ...current, [product.id]: Math.min(product.stock_quantity, (current[product.id] ?? 0) + 1) }))} className="rounded-lg px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40 sm:rounded-full sm:px-4 sm:py-2 sm:text-sm" style={{ backgroundColor: primary }}>{product.stock_quantity <= 0 ? "Sold out" : (cart[product.id] ?? 0) > 0 ? "Add +" : "Add"}</button>
            </div>}
          </div>
          {product.stock_quantity <= 0 && <p className="mt-2 text-xs text-rose-600">Out of stock</p>}
        </div>
      </article>)}</div> : <p className="mt-8 rounded-2xl bg-slate-50 p-10 text-center text-slate-500">Products will appear here soon.</p>}
    </section>
    <section id="cart" className="px-5 py-14" style={{ backgroundColor: background }}><div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[.8fr_1.2fr]">
      <div><h2 className="text-2xl font-black">Your order</h2>{selected.length ? selected.map(product => <div key={product.id} className="mt-4 flex justify-between gap-4 text-sm"><span>{product.name} × {cart[product.id]}</span><b>{money(Number(product.price) * cart[product.id])}</b></div>) : <p className="mt-3 text-sm text-slate-500">Your cart is empty. Products with sizes must be ordered from their product page.</p>}
        <div className="mt-6 flex justify-between border-t pt-4 font-black"><span>Subtotal</span><span>{money(total)}</span></div><p className="mt-3 text-xs leading-5 text-slate-500">Delivery fees and final availability will be confirmed by the merchant.</p>
      </div>
      <form onSubmit={checkout} className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-black">Checkout</h2>
        {editorMode && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Checkout is disabled in preview mode.</p>}
        <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Your name<input required disabled={editorMode} value={name} onChange={event => setName(event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label><label className="text-sm font-bold">Phone number<input required disabled={editorMode} value={phone} onChange={event => setPhone(event.target.value)} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label></div>
        <label className="mt-4 block text-sm font-bold">Fulfilment<select disabled={editorMode} value={method} onChange={event => setMethod(event.target.value as "delivery" | "pickup")} className="mt-2 w-full rounded-xl border p-3 font-normal"><option value="delivery">Delivery</option><option value="pickup">Pickup</option></select></label>
        {method === "delivery" && <label className="mt-4 block text-sm font-bold">Delivery address<textarea required disabled={editorMode} value={address} onChange={event => setAddress(event.target.value)} rows={3} className="mt-2 w-full rounded-xl border p-3 font-normal" /></label>}
        <button disabled={editorMode || busy || !selected.length} className="mt-6 w-full rounded-xl py-3.5 font-bold text-white disabled:opacity-40" style={{ backgroundColor: primary }}>{busy ? "Placing order…" : "Place order"}</button>
        {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
      </form>
    </div></section>
    <footer id="footer" onClick={editorMode ? () => onSelectSection?.("footer") : undefined} className={`border-t px-5 py-8 text-center text-xs text-slate-400 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("footer")}`}>{store.name} · Powered by GamShopify</footer>
  </main>;
}
