"use client";
import { useEffect, useState } from "react";
import { ShoppingCart, Star, Globe, Instagram, Facebook, Youtube, MessageCircle, Search } from "lucide-react";
import Image from "next/image";

type Product = { id: string; slug: string; name: string; description: string | null; price: number; images: string[] | null; stock_quantity: number; attributes?: unknown };
type ProductRating = { average: number; count: number };
type Store = { id: string; name: string; slug: string; description: string | null; category?: string | null; contact_email?: string | null; contact_phone?: string | null; delivery_enabled?: boolean; pickup_enabled?: boolean; business_address?: string | null; return_policy?: string | null; terms?: string | null; currency: string; theme: unknown; content: unknown; logo_url: string | null; verified_business?: boolean; trusted_seller?: boolean; social_links?: Record<string,string> | null };
type CollectionGroup = { id: string; name: string; description?: string; image?: string; productIds: string[] };
type ContentSection = { type: string; heading?: string; subheading?: string; body?: string; items?: string[]; itemImages?: string[]; productIds?: string[]; groups?: CollectionGroup[] };
type StoreContent = { tagline?: string; heroImage?: string; navigation?: { label: string; href: string }[]; sections?: ContentSection[] };
function hasProductOptions(attributes: unknown) {
  if (!attributes || typeof attributes !== "object") return false;
  const options = attributes as { sizes?: unknown; colors?: unknown };
  return (Array.isArray(options.sizes) && options.sizes.length > 0) || (Array.isArray(options.colors) && options.colors.length > 0);
}

function readableOn(color: string) {
  const hex = color.trim().replace("#", "");
  if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) return "#ffffff";
  const full = hex.length === 3 ? hex.split("").map(char => char + char).join("") : hex;
  const channels = [0, 2, 4].map(index => parseInt(full.slice(index, index + 2), 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2] > 0.42 ? "#111827" : "#ffffff";
}

export function Storefront({ store, products, productRatings = {}, editorMode = false, isOwner = false, selectedSection, onSelectSection, trustedSeller = false, page = "home" }: {
  store: Store; products: Product[]; productRatings?: Record<string,ProductRating>; editorMode?: boolean; isOwner?: boolean; selectedSection?: string; onSelectSection?: (section: string) => void; trustedSeller?: boolean; page?: "home" | "products" | "about";
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [sizedCart, setSizedCart] = useState<{productId:string;quantity:number;size?:string;color?:string}[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  useEffect(() => { try { const cartKey = "vendora-cart-" + store.id; const legacyKey = "gamshopify-cart-" + store.id; const rawCart = localStorage.getItem(cartKey) ?? localStorage.getItem(legacyKey) ?? "[]"; if (!localStorage.getItem(cartKey) && localStorage.getItem(legacyKey)) localStorage.setItem(cartKey, rawCart); const saved = JSON.parse(rawCart); if (Array.isArray(saved)) { const mapped: Record<string,number> = {}; const sized = []; for (const line of saved) if (line && typeof line.productId === "string") { if (line.size || line.color) sized.push(line); else mapped[line.productId] = Math.min(30, Math.max(0, Number(line.quantity) || 0)); } setCart(mapped); setSizedCart(sized); } } catch {} setCartLoaded(true); }, [store.id]);
  useEffect(() => { if (cartLoaded) localStorage.setItem("vendora-cart-" + store.id, JSON.stringify([...Object.entries(cart).filter(([,q]) => q > 0).map(([productId,quantity]) => ({productId,quantity})), ...sizedCart])); }, [cart,sizedCart,cartLoaded,store.id]);
  const selected = products.filter(product => !hasProductOptions(product.attributes) && (cart[product.id] ?? 0) > 0);
  const total = selected.reduce((sum, product) => sum + Number(product.price) * (cart[product.id] ?? 0), 0) + sizedCart.reduce((sum,line) => { const product=products.find(p=>p.id===line.productId); return sum+(product?Number(product.price)*line.quantity:0); },0);
  const theme = (store.theme && typeof store.theme === "object" ? store.theme : {}) as { template?: string; primaryColor?: string; accentColor?: string; backgroundColor?: string; atelierHeaderStyle?: string; atelierFooterStyle?: string; atelierCardStyle?: string; atelierReviewStyle?: string };
  const legacyTemplates: Record<string,string> = { modern:"lifestyle", minimal:"clean-commerce", classic:"lifestyle", bold:"impact" };
  const requestedTemplate = theme.template ?? "lifestyle";
  const template = legacyTemplates[requestedTemplate] ?? (["impact","clean-commerce","lifestyle","electric","atelier"].includes(requestedTemplate) ? requestedTemplate : "lifestyle");
  const primary = theme.primaryColor || (template === "electric" ? "#000000" : "#0755e8"); const accent = theme.accentColor || (template === "electric" ? "#000000" : "#ff9f1c"); const background = theme.backgroundColor || "#FFFFFF";
  const atelierHeaderStyle = theme.atelierHeaderStyle || "editorial"; const atelierFooterStyle = theme.atelierFooterStyle || "dark"; const atelierCardStyle = theme.atelierCardStyle || "editorial"; const atelierReviewStyle = theme.atelierReviewStyle || "stars";
  const isMinimal = template === "clean-commerce"; const isClassic = template === "atelier"; const isBold = template === "impact"; const isModern = template === "lifestyle"; const isElectric = template === "electric"; const isMosaic = template === "mosaic";
  const footerBackground = isClassic ? (atelierFooterStyle === "light" ? background : atelierFooterStyle === "brand" ? primary : "#171411") : primary;
  const footerText = readableOn(footerBackground); const footerMuted = footerText === "#ffffff" ? "text-white/80" : "text-slate-700"; const footerSubtle = footerText === "#ffffff" ? "text-white/65" : "text-slate-600";
  const templateLabel = isModern ? "LIFESTYLE COLLECTION" : isMinimal ? "CLEAN COMMERCE" : isClassic ? "THE ATELIER EDIT" : isElectric ? "THE ELECTRIC EDIT" : isMosaic ? "THE MOSAIC COLLECTION" : "THE IMPACT DROP";
  const content = (store.content && typeof store.content === "object" ? store.content : {}) as StoreContent;
  const extraSections = (content.sections ?? []).filter(section => section.type !== "hero");
  const storeIntroduction = store.description?.trim() || (() => {
    const category = (store.category || "").toLowerCase();
    if (category.includes("beauty") || category.includes("skin") || category.includes("cosmetic") || category.includes("personal care")) return "Discover beauty and personal care essentials selected to support your everyday self-care routine.";
    if (category.includes("fashion") || category.includes("clothing") || category.includes("apparel")) return "Explore thoughtfully selected styles and everyday pieces to help you express your look with confidence.";
    if (category.includes("electronic") || category.includes("technology") || category.includes("phone") || category.includes("computer")) return "Discover useful technology, electronics and accessories chosen to make everyday life easier.";
    if (category.includes("food") || category.includes("grocery") || category.includes("beverage")) return "Explore everyday favourites and carefully selected products for your home, table and routine.";
    if (category.includes("home") || category.includes("furniture") || category.includes("decor")) return "Discover considered pieces and practical essentials to make your space feel more like home.";
    if (category.includes("health") || category.includes("wellness") || category.includes("fitness")) return "Explore products selected to support your everyday wellbeing, movement and lifestyle.";
    if (category.includes("jewellery") || category.includes("jewelry") || category.includes("accessories")) return "Discover distinctive finishing touches and accessories for everyday moments and special occasions.";
    return "Explore our collection of carefully selected products, discover something you love and enjoy a simple shopping experience.";
  })();
  const heroSlides = content.heroImage
    ? [{ image: content.heroImage, name: store.name, description: storeIntroduction }]
    : products.flatMap(product => product.images?.[0] ? [{ image: product.images[0], name: product.name, description: product.description || storeIntroduction }] : []).slice(0, 3);
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [failedHeroImages, setFailedHeroImages] = useState<string[]>([]);
  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = window.setInterval(() => setActiveHeroSlide(current => (current + 1) % heroSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);
  const heroSlideIndex = heroSlides.length ? activeHeroSlide % heroSlides.length : 0;
  const currentHero = heroSlides[heroSlideIndex];
  const hasVisibleHeroImage = heroSlides.some(slide => !failedHeroImages.includes(slide.image));
  const productCategory = (product: Product) => {
    const attrs = product.attributes && typeof product.attributes === "object" ? product.attributes as { category?: unknown } : {};
    return typeof attrs.category === "string" ? attrs.category.trim() : "";
  };
  const storeType = (store.category || "").toLowerCase();
  const categorySuggestions = storeType.includes("fashion") || storeType.includes("cloth") || storeType.includes("shoe")
    ? ["Men", "Women", "Shoes", "Kids", "Bags", "Accessories"]
    : storeType.includes("elect") || storeType.includes("computer") || storeType.includes("phone")
      ? ["Phones", "Laptops", "Computers", "Accessories", "Audio", "Gaming"]
      : storeType.includes("beauty") || storeType.includes("cosmetic")
        ? ["Skincare", "Makeup", "Haircare", "Fragrance", "Personal care"]
        : storeType.includes("home") || storeType.includes("furniture")
          ? ["Furniture", "Home decor", "Kitchen", "Bedding", "Lighting"]
          : [];
  const availableCategories = [...new Set([...categorySuggestions, ...products.map(productCategory).filter(Boolean)])]
    .filter(category => products.some(product => productCategory(product).toLowerCase() === category.toLowerCase()));
  const filteredProducts = products.filter(product => {
    const matchesSearch = !searchTerm.trim() || [product.name, product.description || "", productCategory(product)].join(" ").toLowerCase().includes(searchTerm.trim().toLowerCase());
    const matchesCategory = selectedCategory === "All" || productCategory(product).toLowerCase() === selectedCategory.toLowerCase();
    const matchesStock = !inStockOnly || product.stock_quantity > 0;
    return matchesSearch && matchesCategory && matchesStock;
  });
  const sortedProducts = [...filteredProducts].sort((a,b) => {
    if (sortBy === "price-low") return Number(a.price) - Number(b.price);
    if (sortBy === "price-high") return Number(b.price) - Number(a.price);
    if (sortBy === "name") return a.name.localeCompare(b.name);
    if (sortBy === "rating") return (productRatings[b.id]?.average ?? 0) - (productRatings[a.id]?.average ?? 0) || (productRatings[b.id]?.count ?? 0) - (productRatings[a.id]?.count ?? 0);
    if (sortBy === "stock") return b.stock_quantity - a.stock_quantity;
    return 0;
  });
  const money = (amount: number) => new Intl.NumberFormat("en-GM", { style: "currency", currency: store.currency }).format(amount);
  const cartWhatsappMessage = "Hello " + store.name + ", I would like to order:\n" + [...selected.map(product => product.name + " x " + cart[product.id]), ...sizedCart.map(line => { const product = products.find(item => item.id === line.productId); return (product?.name || "Product") + (line.size ? " (Size " + line.size + ")" : "") + (line.color ? " (Colour " + line.color + ")" : "") + " x " + line.quantity; })].join("\n") + "\nSubtotal: " + money(total);
  const selectedClass = (section: string) => editorMode && selectedSection === section ? "outline outline-4 outline-amber-400 outline-offset-[-4px]" : "";

  const nav = [{ label: "Home", href: "/shop/"+store.slug }, { label: "Products", href: "/shop/"+store.slug+"/products" }, { label: "About", href: "/shop/"+store.slug+"/about" }];
  return <main data-store-template={template} className={`min-h-screen ${isClassic ? "font-serif" : "font-sans"}`} style={{ backgroundColor: background }}>
    {!isMinimal && !isClassic && <div className="px-5 py-2 text-center text-xs font-semibold text-white" style={{ backgroundColor: primary }}>{isElectric ? "SHOP THE LATEST · " + store.name : isBold ? "THE IMPACT DROP · SHOP THE LATEST" : isMosaic ? "DISCOVER MORE · " + store.name : isModern ? "A CONSIDERED COLLECTION · " + store.name : "Welcome to " + store.name}</div>}
    <header onClick={editorMode ? () => onSelectSection?.("header") : undefined} className={`${isClassic ? "border-b" : isMinimal ? "border-b border-slate-100 bg-white" : (isBold || isElectric) ? "border-b-4 bg-white" : isMosaic ? "border-b border-slate-200 bg-[#f4f5f7]" : "border-b border-slate-100 bg-white"} ${editorMode ? "cursor-pointer" : ""} ${selectedClass("header")}`} style={isClassic ? {borderColor:accent,backgroundColor:background,color:primary} : isBold ? {borderColor:primary} : undefined}>
      {isClassic ? <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${atelierHeaderStyle === "centered" ? "py-6 sm:py-8" : atelierHeaderStyle === "compact" ? "py-2 sm:py-3" : "py-4 sm:py-5"}`}>
        <div className="grid grid-cols-[1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-5">
          <a href={"/shop/"+store.slug} aria-label={store.name+" home"} className="flex min-w-0 items-center gap-3 text-xl font-serif tracking-[.08em] sm:text-2xl">{store.logo_url ? <Image src={store.logo_url} alt={store.name+" logo"} width={220} height={64} sizes="(max-width: 640px) 120px, 220px" className="h-10 w-auto max-w-32 object-contain sm:h-14 sm:max-w-52"/> : <span className="truncate">{store.name}</span>}<span className="hidden border-l pl-3 font-sans text-[9px] uppercase tracking-[.2em] opacity-55 lg:inline" style={{borderColor:accent}}>The official store</span></a>
          <nav aria-label="Store navigation" className="col-span-2 row-start-2 flex items-center justify-center gap-5 border-t pt-3 text-[10px] font-semibold uppercase tracking-[.18em] sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:gap-7 sm:border-0 sm:pt-0 sm:text-xs" style={{color:primary}}>{nav.map(item=><a key={item.label} href={item.href} className="transition hover:opacity-60">{item.label}</a>)}</nav>
          <div className="flex items-center justify-self-end gap-2 sm:gap-3"><a href={"/shop/"+store.slug+"/products"} aria-label="Browse products" className="grid h-9 w-9 place-items-center transition hover:opacity-60" style={{color:primary}}><Search size={18} strokeWidth={1.6}/></a><a href={"/shop/"+store.slug+"/cart"} aria-label={"View cart, "+(selected.reduce((sum, product) => sum + cart[product.id], 0) + sizedCart.reduce((sum,line)=>sum+line.quantity,0))+" items"} className="relative grid h-9 w-9 place-items-center transition hover:opacity-60" style={{color:primary}}><ShoppingCart size={19} strokeWidth={1.6}/>{(selected.reduce((sum, product) => sum + cart[product.id], 0) + sizedCart.reduce((sum,line)=>sum+line.quantity,0))>0&&<span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-black text-white" style={{backgroundColor:accent,color:readableOn(accent)}}>{selected.reduce((sum, product) => sum + cart[product.id], 0) + sizedCart.reduce((sum,line)=>sum+line.quantity,0)}</span>}</a></div>
        </div>
      </div> : <div className={`mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1 px-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-2 sm:px-5 ${isMinimal ? "py-2 sm:py-4" : (isBold || isElectric) ? "py-2 sm:py-3" : isMosaic ? "py-2 sm:py-3" : "py-2 sm:py-4"}`}>
        <div className={`flex min-w-0 items-center gap-1 sm:gap-3 ${(isBold || isElectric) ? "text-2xl font-black uppercase tracking-tight" : isMosaic ? "text-lg font-black tracking-tight" : "text-xl font-black"}`}>{store.logo_url ? <Image src={store.logo_url} alt={store.name + " logo"} width={192} height={56} sizes="(max-width: 640px) 64px, 192px" className="h-9 w-auto max-w-16 object-contain sm:h-12 sm:max-w-48" /> : <span className="max-w-16 truncate text-xs sm:max-w-none sm:text-inherit">{store.name}</span>}</div>
        <nav aria-label="Store navigation" className="flex min-w-0 items-center justify-center gap-2 whitespace-nowrap text-[10px] font-semibold text-slate-600 sm:gap-6 sm:text-sm">{nav.map(item => <a key={item.label} href={item.href} className="transition hover:opacity-70">{item.label}</a>)}</nav>
        <div className="flex shrink-0 items-center justify-self-end"><a href={"/shop/"+store.slug+"/cart"} aria-label={"View cart, "+(selected.reduce((sum, product) => sum + cart[product.id], 0) + sizedCart.reduce((sum,line)=>sum+line.quantity,0))+" items"} className="relative grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 transition hover:border-slate-400 hover:shadow-sm sm:h-10 sm:w-10"><ShoppingCart size={17}/>{(selected.reduce((sum, product) => sum + cart[product.id], 0) + sizedCart.reduce((sum,line)=>sum+line.quantity,0))>0&&<span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-black text-white" style={{backgroundColor:primary}}>{selected.reduce((sum, product) => sum + cart[product.id], 0) + sizedCart.reduce((sum,line)=>sum+line.quantity,0)}</span>}</a></div>
      </div>}
    </header>
    {page === "home" && <>
    <section id="top" onClick={editorMode ? () => onSelectSection?.("hero") : undefined} className={`relative isolate overflow-hidden px-5 ${isMinimal ? "min-h-0 bg-white py-16 text-slate-900 sm:py-24" : isClassic ? "min-h-[430px] py-10 sm:min-h-[560px] sm:py-14" : isBold ? "min-h-[480px] py-20 text-white sm:min-h-[600px]" : isElectric ? "min-h-[340px] py-9 text-white sm:min-h-[460px] sm:py-12" : isMosaic ? "min-h-[360px] py-14 text-white sm:min-h-[440px]" : "min-h-[420px] py-16 text-white sm:min-h-[520px] sm:py-24"} ${editorMode ? "cursor-pointer" : ""} ${selectedClass("hero")}`}>
      {currentHero && !failedHeroImages.includes(currentHero.image) && <Image key={currentHero.image} src={currentHero.image} alt={currentHero.name ?? store.name} fill priority sizes="100vw" onError={() => setFailedHeroImages(current => current.includes(currentHero.image) ? current : [...current, currentHero.image])} className={`z-0 ${isMinimal ? "right-4 top-8 h-[75%] w-[36%] rounded-2xl object-cover sm:right-8 sm:w-[38%]" : isClassic ? "right-0 top-0 h-full w-full object-cover sm:left-[43%] sm:w-[57%]" : isModern ? "right-0 top-0 h-full w-[58%] object-cover" : isMosaic ? "right-0 top-0 h-[82%] w-[54%] object-cover" : "inset-0 h-full w-full object-cover"}`} />}
      {!isMinimal && <div className="absolute inset-0 z-[1]" style={{ background: isClassic ? `linear-gradient(90deg, ${background} 0%, color-mix(in srgb, ${background} 96%, transparent) 36%, color-mix(in srgb, ${background} 76%, transparent) 56%, color-mix(in srgb, ${background} 8%, transparent) 100%)` : isModern ? `linear-gradient(90deg, ${primary} 0%, ${primary} 42%, rgba(2,6,23,.08) 100%)` : hasVisibleHeroImage ? (isElectric ? `linear-gradient(100deg,color-mix(in srgb, ${primary} 96%, transparent),color-mix(in srgb, ${primary} 24%, transparent))` : isMosaic ? `linear-gradient(90deg,color-mix(in srgb, ${primary} 96%, transparent),color-mix(in srgb, ${primary} 10%, transparent))` : "linear-gradient(90deg, rgba(2,6,23,.88), rgba(2,6,23,.42))") : primary }} />}
      <div className={`relative z-10 mx-auto flex max-w-6xl flex-col justify-center ${isClassic ? "min-h-[340px] items-start text-left sm:min-h-[430px] sm:max-w-6xl" : isMinimal ? `min-h-[300px] max-w-6xl sm:min-h-[340px] ${hasVisibleHeroImage ? "pr-[40%]" : ""}` : isBold ? "min-h-[340px] max-w-6xl sm:min-h-[420px]" : isElectric ? "min-h-[260px] max-w-6xl sm:min-h-[320px]" : isMosaic ? "min-h-[270px] max-w-6xl sm:min-h-[320px]" : "min-h-[300px] max-w-xl sm:min-h-[360px]"}`}>
        <p className={`text-xs font-bold uppercase tracking-[.2em] ${isMinimal || isClassic ? "text-slate-500" : "text-white/80"}`}>{store.category?.trim() || (isModern ? "CURATED FOR EVERY DAY" : isMinimal ? "LESS, BUT BETTER" : isClassic ? "TIMELESS BY DESIGN" : isElectric ? "HOT PICKS · RIGHT NOW" : "THE COLLECTION")}</p>
        <h1 className={`mt-4 max-w-3xl text-4xl tracking-tight sm:text-6xl ${isMinimal ? "font-light leading-tight" : isClassic ? "font-serif font-medium" : isBold || isElectric ? "font-black uppercase leading-[.9] tracking-tighter sm:text-8xl" : isMosaic ? "font-black leading-[.95] tracking-tight sm:text-7xl" : "font-black"}`}>{store.name}</h1>
        <p className={`mt-4 max-w-2xl text-sm font-bold uppercase tracking-widest ${isMinimal || isClassic ? "text-slate-500" : "text-white/80"}`}>{content.tagline?.trim() || (store.category ? "Discover our " + store.category.toLowerCase() + " collection." : "Discover something worth coming back for.")}</p>
        <p className={`mt-5 max-w-2xl text-lg leading-8 ${isMinimal || isClassic ? "text-slate-600" : "text-white/90"} ${isClassic ? "sm:pr-[42%]" : ""}`}>{storeIntroduction}</p>
        <a href={"/shop/"+store.slug+"/products"} onClick={event => event.stopPropagation()} className={`mt-8 inline-flex w-fit px-6 py-3.5 text-sm font-bold transition hover:-translate-y-0.5 ${isMinimal ? "border-b-2 px-0" : isClassic ? "border px-8" : isBold ? "rounded-md bg-white uppercase tracking-widest" : "rounded-none bg-white"}`} style={isMinimal ? { color: primary, borderColor: accent } : isClassic ? { color: readableOn(primary), borderColor: primary, backgroundColor: primary } : { color: primary }}>Shop collection</a>
      </div>
      {heroSlides.length > 1 && !isMinimal && <div className="absolute bottom-6 right-5 z-10 flex items-center gap-3 sm:right-10">
        <button type="button" aria-label="Previous featured product" onClick={event => { event.stopPropagation(); setActiveHeroSlide(current => (current - 1 + heroSlides.length) % heroSlides.length); }} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-black/30 text-xl text-white">‹</button>
        <span className="text-xs font-bold text-white">{heroSlideIndex + 1} / {heroSlides.length}</span>
        <button type="button" aria-label="Next featured product" onClick={event => { event.stopPropagation(); setActiveHeroSlide(current => (current + 1) % heroSlides.length); }} className="grid h-10 w-10 place-items-center rounded-full border border-white/60 bg-black/30 text-xl text-white">›</button>
      </div>}
    </section>
    {isClassic && <><section className="mx-auto max-w-6xl px-5 py-10 sm:py-14"><div className="mb-6 flex items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.24em]" style={{color:accent}}>Explore the edit</p><h2 className="mt-2 font-serif text-3xl sm:text-4xl" style={{color:primary}}>Our Collections</h2><p className="mt-2 text-sm opacity-70">Discover pieces selected for your everyday.</p></div><a href={"/shop/"+store.slug+"/products"} className="shrink-0 text-xs font-semibold" style={{color:primary}}>View all products →</a></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">{products.slice(0,4).map((product,index)=><a key={product.id} href={"/shop/"+store.slug+"/"+product.slug} className="group relative flex aspect-[4/5] items-end overflow-hidden" style={{backgroundColor:background}}><span className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"/>{product.images?.[0] && <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105"/>}<span className="relative z-10 p-4 text-sm font-semibold text-white sm:p-5">{productCategory(product) || product.name}<span className="mt-1 block text-[10px] font-normal tracking-wide text-white/80">Explore collection ↗</span></span></a>)}</div></section><section className="px-5 py-10 sm:py-14" style={{backgroundColor:background}}><div className="mx-auto grid max-w-6xl items-center gap-8 sm:grid-cols-2 sm:gap-14"><div className="relative min-h-[220px] overflow-hidden sm:min-h-[320px]" style={{backgroundColor:accent+"22"}}>{products.find(product=>product.images?.[0])?.images?.[0] && <Image src={products.find(product=>product.images?.[0])!.images![0]} alt={store.name+" brand story"} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover"/>}</div><div><p className="text-[10px] font-bold uppercase tracking-[.24em]" style={{color:accent}}>A little about us</p><h2 className="mt-3 font-serif text-3xl leading-tight sm:text-4xl" style={{color:primary}}>Thoughtful choices.<br/><i>Made for you.</i></h2><p className="mt-4 max-w-lg text-sm leading-7 opacity-75">{store.description?.trim() || storeIntroduction}</p><a href={"/shop/"+store.slug+"/about"} className="mt-6 inline-flex border px-6 py-3 text-xs font-semibold tracking-widest transition hover:opacity-80" style={{borderColor:primary,backgroundColor:primary,color:readableOn(primary)}}>OUR STORY ↗</a></div></div></section></>}{extraSections.map((section, index) => {
      const sectionProducts = Array.isArray(section.productIds) ? products.filter(product => section.productIds!.includes(product.id)) : products.slice(0,4);
      const isBanner = section.type === "image_banner" || section.type === "promo";
      return <section key={index} onClick={editorMode ? () => onSelectSection?.("content-" + index) : undefined} className={`mx-auto max-w-6xl px-5 py-8 sm:py-10 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("content-" + index)}`}>
        {section.type === "product_collections" ? <div>
          <div className="mb-5"><p className="text-xs font-black uppercase tracking-[.2em]" style={{color:accent}}>Curated edits</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">{section.heading ?? "Shop our collections"}</h2>{section.subheading && <p className="mt-2 text-sm text-slate-500">{section.subheading}</p>}</div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(section.groups ?? []).filter(group => editorMode || group.productIds.some(id => products.some(product => product.id === id))).map(group => {
            const groupProducts = group.productIds.map(id => products.find(product => product.id === id)).filter((product): product is Product => Boolean(product)).slice(0,4);
            return <article key={group.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">{group.image ? <Image src={group.image} alt={group.name} fill sizes="(max-width: 640px) 90vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105"/> : <div className="grid h-full grid-cols-2 gap-1 p-1">{groupProducts.length ? groupProducts.slice(0,4).map(product => <div key={product.id} className="relative overflow-hidden bg-white">{product.images?.[0] ? <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 640px) 45vw, 20vw" className="object-cover"/> : <span className="grid h-full place-items-center text-xs text-slate-400">Product</span>}</div>) : <div className="col-span-2 grid place-items-center text-xs text-slate-400">Choose a collection image or select products</div>}</div>}</div>
              <div className="p-4"><h3 className="font-black text-slate-900">{group.name}</h3>{group.description && <p className="mt-1 text-sm text-slate-500">{group.description}</p>}<p className="mt-2 text-xs font-semibold" style={{color:primary}}>{groupProducts.length} {groupProducts.length===1?"product":"products"}</p></div>
            </article>;
          })}</div>
        </div> : ["collections","categories"].includes(section.type) ? <div className="rounded-3xl bg-slate-50 p-5 sm:p-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.2em]" style={{color:accent}}>Explore</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">{section.heading ?? "Shop by collection"}</h2><p className="mt-2 text-sm text-slate-500">{section.subheading ?? "Find the right picks for you."}</p></div><a href="#products" className="text-sm font-bold" style={{color:primary}}>View all →</a></div>
          <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${isClassic ? "lg:gap-5" : ""}`}>{(section.items && Array.isArray(section.items) ? section.items as string[] : ["New arrivals","Best sellers","Everyday essentials"]).slice(0,6).map((label,i)=><a key={label} href="#products" className={`group relative flex min-h-32 items-end overflow-hidden p-4 text-base font-black text-white shadow-sm transition hover:-translate-y-1 sm:min-h-48 sm:p-5 sm:text-lg ${isClassic ? "aspect-[4/5] rounded-none" : "rounded-2xl"}`} style={{background:"linear-gradient(135deg, "+(i%2?accent:primary)+", #0f172a)"}}>{section.itemImages?.[i] && <Image src={section.itemImages[i]} alt={label} fill sizes="(max-width: 640px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105"/>}<span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"/><span className="relative z-10">{label}</span></a>)}</div>
        </div> : ["hot_sales","featured_products"].includes(section.type) ? <div>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.2em]" style={{color:accent}}>{section.type === "hot_sales" ? "Trending now" : "Hand-picked for you"}</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">{section.heading ?? (section.type === "hot_sales" ? "Hot sales" : "Featured products")}</h2><p className="mt-2 text-sm text-slate-500">{section.subheading ?? section.body ?? "Discover products from our store."}</p></div><a href="#products" className="text-sm font-bold" style={{color:primary}}>Shop all →</a></div>
           <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">{sectionProducts.map(product=><article key={product.id} className={`group min-w-0 overflow-hidden bg-white transition hover:-translate-y-1 hover:shadow-lg ${isElectric ? "rounded-2xl border-2" : "rounded-3xl border border-slate-200"}`} style={{borderColor:primary,color:primary}}>
             <div className="relative aspect-square overflow-hidden bg-slate-100">
               <a href={"/shop/"+store.slug+"/"+product.slug} aria-label={"View "+product.name} className="block h-full w-full">{product.images?.[0]?<Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.04]"/>:<div className="grid h-full place-items-center text-xs text-slate-400">Product photo</div>}</a>
               {product.stock_quantity<=0&&<span className="absolute left-2 top-2 rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white">Sold out</span>}
               {!editorMode&&!hasProductOptions(product.attributes)&&product.stock_quantity>0&&<button type="button" aria-label={"Add "+product.name+" to cart"} onClick={()=>setCart(current=>({...current,[product.id]:Math.min(product.stock_quantity,(current[product.id]??0)+1)}))} className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-900 shadow-lg transition hover:scale-110" onMouseEnter={event=>{event.currentTarget.style.backgroundColor=primary;event.currentTarget.style.color="#ffffff";}} onMouseLeave={event=>{event.currentTarget.style.backgroundColor="#ffffff";event.currentTarget.style.color="#0f172a";}}><ShoppingCart size={18}/></button>}
             </div>
             <div className="p-3 sm:p-4">
               <div className="mb-2 flex min-h-4 items-center justify-between gap-2"><p className="truncate text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{productCategory(product)||"General"}</p>{product.stock_quantity>0&&<span className="shrink-0 text-[10px] font-semibold text-blue-600">In stock</span>}</div>
               <a href={"/shop/"+store.slug+"/"+product.slug} className="line-clamp-2 min-h-10 text-[13px] font-black leading-5 text-slate-900 sm:text-sm">{product.name}</a>
               <div className="mt-3 flex flex-wrap items-end justify-between gap-2 border-t border-slate-300 pt-3"><div><p className="text-[10px] font-medium uppercase tracking-wider" style={{color:isElectric ? "#f97316" : accent}}>Price</p><p className="mt-0.5 text-base font-black tracking-tight text-slate-900 sm:text-lg">{money(Number(product.price))}</p></div><a href={"/shop/"+store.slug+"/"+product.slug} className="rounded-xl border-2 px-3 py-2 text-[10px] font-bold sm:text-xs" style={{borderColor:isElectric ? "#f97316" : accent,color:primary}}>Details</a></div>
             </div>
           </article>)}</div>
        </div> : <div className={`rounded-3xl p-7 sm:p-12 ${isBanner ? "text-white" : "bg-slate-50 text-slate-900"}`} style={isBanner ? {background:"linear-gradient(120deg, "+primary+", #071746)"} : undefined}>
          <p className="text-xs font-black uppercase tracking-[.2em]" style={isBanner?{color:accent}:{color:primary}}>{section.type === "promo" ? "Special offer" : section.type === "text" ? "About us" : "Discover more"}</p>
          <h2 className="mt-3 text-2xl font-black sm:text-3xl">{section.heading ?? (section.type === "promo" ? "A little something for you" : "More from " + store.name)}</h2>
          {section.subheading && <p className="mt-3 text-lg">{section.subheading}</p>}
          {section.body && <p className="mt-4 max-w-3xl leading-7 opacity-80">{section.body}</p>}
          {isBanner && <a href="#products" className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-sm font-black" style={{color:primary}}>Explore products</a>}
        </div>}
      </section>;
    })}
    </>}
    {page === "products" && <>
    <section id="products" onClick={editorMode ? () => onSelectSection?.("products") : undefined} className={`mx-auto max-w-6xl px-3 py-9 sm:px-5 sm:py-14 ${editorMode ? "cursor-pointer" : ""} ${selectedClass("products")}`}>
      <div className="flex flex-wrap items-end justify-end gap-3 px-1 sm:px-0"><span className="text-xs text-slate-500 sm:text-sm">{filteredProducts.length} of {products.length} products</span></div>
      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label htmlFor="store-product-search" className="sr-only">Search products</label>
        <input id="store-product-search" type="search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search products, brands or categories…" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/>
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600"><span className="whitespace-nowrap">Sort by</span><select aria-label="Sort products" value={sortBy} onChange={event => setSortBy(event.target.value)} className="min-h-10 min-w-0 border-0 bg-transparent py-1 text-sm font-bold text-slate-900 outline-none"><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option><option value="name">Name</option><option value="stock">Availability</option></select></label>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {availableCategories.length > 0 ? <div className="flex max-w-full gap-2 overflow-x-auto pb-1">{["All", ...availableCategories].map(category => <button key={category} type="button" onClick={() => setSelectedCategory(category)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${selectedCategory===category?"border-transparent text-white":"border-slate-200 bg-white text-slate-600 hover:border-slate-400"}`} style={selectedCategory===category?{backgroundColor:primary}:undefined}>{category}</button>)}</div> : <span className="text-xs text-slate-500">Browse all products</span>}
        <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={inStockOnly} onChange={event => setInStockOnly(event.target.checked)} className="h-4 w-4 rounded border-slate-300"/> In stock only</label>
      </div>
      {sortedProducts.length ? <div className={`mt-5 grid grid-cols-2 gap-2.5 sm:mt-7 sm:gap-4 ${isMinimal ? "sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" : isClassic ? "sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4" : isBold ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : isModern ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3" : isElectric ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4"}`}>{sortedProducts.map((product,index) => {
        const hasSizes = hasProductOptions(product.attributes);
        const inCart = cart[product.id] ?? 0;
        const category = productCategory(product);
        const rating = productRatings[product.id];
        return <article key={product.id} className={`group min-w-0 overflow-hidden transition duration-500 ${isClassic ? (atelierCardStyle === "framed" ? "border shadow-sm hover:-translate-y-1 hover:shadow-xl" : atelierCardStyle === "minimal" ? "border-b hover:opacity-95" : "shadow-none hover:-translate-y-1") : `rounded-2xl border-2 ${isBold ? "bg-[#111] text-white shadow-xl hover:shadow-2xl" : "bg-white shadow-sm hover:-translate-y-1 hover:shadow-lg"}`} ${isMosaic && index === 0 ? "col-span-2 sm:col-span-2 lg:col-span-2" : ""}`} style={{borderColor:isClassic?accent+"55":primary,color:primary,backgroundColor:isClassic?background:undefined}}>
          <div className="relative overflow-hidden" style={isBold?{backgroundColor:background}:undefined}>
            <a href={"/shop/"+store.slug+"/"+product.slug} aria-label={"View "+product.name} className={`relative block w-full overflow-hidden ${isClassic ? "aspect-[4/5]" : "aspect-square"}`}>
              {product.images?.[0] ? <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.04]" /> : <div className="grid h-full place-items-center bg-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">Image coming soon</div>}
            </a>
            <div className="absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-3 sm:top-3">
              {inCart > 0 && <span className="rounded-md bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-800 shadow-sm">In cart · {inCart}</span>}
              {product.stock_quantity <= 0 && <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white">Sold out</span>}
              {product.stock_quantity > 0 && product.stock_quantity <= 5 && <span className="rounded-md bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800">Only {product.stock_quantity} left</span>}
              {(productRatings[product.id]?.average ?? 0) >= 4.5 && (productRatings[product.id]?.count ?? 0) >= 2 && <span className="rounded-md bg-amber-400 px-2 py-1 text-[10px] font-black text-slate-950 shadow-sm">TOP RATED</span>}
            </div>
            {!editorMode && !hasSizes && product.stock_quantity > 0 && <button type="button" aria-label={"Add "+product.name+" to cart"} onClick={() => setCart(current => ({ ...current, [product.id]: Math.min(product.stock_quantity, (current[product.id] ?? 0) + 1) }))} className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-900 shadow-lg transition hover:scale-110 hover:text-white sm:bottom-3 sm:right-3 sm:h-11 sm:w-11" onMouseEnter={event => {event.currentTarget.style.backgroundColor=primary;}} onMouseLeave={event => {event.currentTarget.style.backgroundColor="#ffffff";}}><ShoppingCart size={18} strokeWidth={2.2}/></button>}
          </div>
          <div className={`p-3 sm:p-4 ${isElectric ? "bg-white text-slate-900" : isBold ? "bg-[#111] text-white" : isClassic ? (atelierCardStyle === "framed" ? "border-t" : "") : isMinimal ? "bg-white" : isModern ? "bg-white" : ""}`} style={isClassic?{backgroundColor:background,color:primary,borderColor:accent+"55"}:isBold?{backgroundColor:background,color:primary}:undefined}>
            <div className="mb-2 flex min-h-4 items-center justify-between gap-2">
              <p className="truncate text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{category || "General"}</p>
              {product.stock_quantity > 0 && <span className={`shrink-0 text-[10px] font-semibold ${isElectric ? "text-blue-600" : "text-emerald-700"}`}>In stock</span>}
            </div>
            <a href={"/shop/"+store.slug+"/"+product.slug} className={`line-clamp-2 min-h-10 text-[13px] leading-5 transition hover:opacity-65 sm:text-sm ${isBold ? "font-black uppercase tracking-tight text-white" : isClassic ? "font-serif" : isElectric ? "font-black uppercase tracking-tight text-slate-900" : isMinimal ? "font-medium text-slate-900" : isModern ? "font-semibold text-slate-900" : "font-semibold text-slate-900"}`} style={isBold?{color:accent}:undefined}>{product.name}</a>
            {rating && rating.count > 0 && (isClassic ? <div className={`mt-2 flex items-center gap-2 text-[10px] ${atelierReviewStyle === "pill" ? "w-fit rounded-full px-2.5 py-1" : atelierReviewStyle === "minimal" ? "tracking-wide" : "tracking-[.08em]"}`} style={atelierReviewStyle === "pill" ? {backgroundColor:accent+"22",color:primary} : {color:primary}}><span className="inline-flex items-center gap-0.5" aria-label={`${rating.average.toFixed(1)} out of 5 stars`}>{[1,2,3,4,5].map(star=><Star key={star} size={10} fill={star<=Math.round(rating.average)?"currentColor":"none"} strokeWidth={1.5} style={{color:accent}}/>)}</span><span className="font-semibold">{rating.average.toFixed(1)}</span><span className="opacity-65">· {rating.count} customer {rating.count===1?"review":"reviews"}</span></div> : <div className="mt-1.5 flex items-center gap-1.5 text-[11px]"><span className="inline-flex items-center gap-1 font-black text-amber-600"><Star size={12} fill="currentColor"/>{rating.average.toFixed(1)}</span><span className="text-slate-400">({rating.count} {rating.count===1?"review":"reviews"})</span></div>)}
            <div className={`mt-3 flex flex-wrap items-end justify-between gap-2 border-t pt-3 ${isBold ? "border-white/20" : "border-slate-100"}`} style={isBold?{borderColor:primary+"33"}:undefined}>
              <div className="min-w-0"><p className={`text-[10px] font-medium uppercase tracking-wider ${isBold ? "" : "text-slate-400"}`} style={isBold?{color:accent}:undefined}>Price</p><p className="mt-0.5 text-base font-black tracking-tight sm:text-lg" style={{color:isBold?accent:isClassic?primary:"#0f172a"}}>{money(Number(product.price))}</p></div>
              {hasSizes ? <a href={"/shop/"+store.slug+"/"+product.slug} className="rounded-lg px-3 py-2 text-[10px] font-bold text-white transition hover:brightness-110 sm:text-xs" style={{backgroundColor:primary}}>Options</a> : <a href={"/shop/"+store.slug+"/"+product.slug} className="rounded-lg border px-3 py-2 text-[10px] font-bold transition hover:opacity-75 sm:text-xs" style={{borderColor:isElectric ? "#f97316" : accent,color:primary}}>Details</a>}
            </div>
          </div>
        </article>;
      })}</div> : <p className="mt-8 rounded-2xl bg-slate-50 p-10 text-center text-slate-500">{products.length ? "No products match these filters." : "Products will appear here soon."}</p>}
    </section>

    </>}
    {page === "about" && <>
    <section id="store-information" className="border-t px-5 py-12 sm:py-16" style={{backgroundColor:background}}>
      <div className="mx-auto max-w-6xl">
        <div className="mb-9 flex flex-col items-center text-center">
          <div className="grid h-28 w-28 place-items-center overflow-hidden rounded-full border-4 border-white bg-white shadow-lg ring-1 ring-slate-200 sm:h-32 sm:w-32">
            {store.logo_url ? <Image src={store.logo_url} alt={store.name + " logo"} width={128} height={128} className="h-full w-full rounded-full object-contain p-2" /> : <span className="text-4xl font-black" style={{color:readableOn("#ffffff")}}>{store.name.slice(0,1).toUpperCase()}</span>}
          </div>
          <h1 className="mt-5 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{store.name}</h1>
          <p className="mt-1 text-sm font-medium text-slate-500">{store.category || "Online store"}</p>
          {store.description && <p className="mt-4 max-w-2xl whitespace-pre-line text-sm leading-7 text-slate-600">{store.description}</p>}
        </div>
        <div className="mb-5 flex flex-wrap justify-center gap-2">
          {store.verified_business && <details className="group relative">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-800"><span aria-hidden="true">✓</span> Verified Business <span className="text-[10px]">ⓘ</span></summary>
            <p className="absolute left-1/2 z-20 mt-2 w-64 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs leading-5 text-slate-600 shadow-xl">Vendora has reviewed the business documents submitted by this seller. This confirms business identity checks, not a guarantee of every transaction.</p>
          </details>}
          {(trustedSeller || store.trusted_seller) && <details className="group relative">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800"><span aria-hidden="true">★</span> Trusted Seller <span className="text-[10px]">ⓘ</span></summary>
            <p className="absolute left-1/2 z-20 mt-2 w-64 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs leading-5 text-slate-600 shadow-xl">This seller has been recognised by Vendora for reliable order fulfilment and customer experience. Seller status is monitored and may be reviewed.</p>
          </details>}
          {!store.verified_business && !(trustedSeller || store.trusted_seller) && <span className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">Seller trust information not yet available</span>}
        </div>
        {store.social_links && Object.values(store.social_links).some(Boolean) && <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-black text-slate-900">Find us online</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {store.social_links.website && <a href={store.social_links.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"><Globe size={17}/> Website</a>}
            {store.social_links.instagram && <a href={store.social_links.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"><Instagram size={17}/> Instagram</a>}
            {store.social_links.facebook && <a href={store.social_links.facebook} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"><Facebook size={17}/> Facebook</a>}
            {store.social_links.tiktok && <a href={store.social_links.tiktok} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">TikTok</a>}
            {store.social_links.youtube && <a href={store.social_links.youtube} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"><Youtube size={17}/> YouTube</a>}
            {store.social_links.whatsapp && <a href={store.social_links.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"><MessageCircle size={17}/> WhatsApp</a>}
          </div>
        </section>}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-black text-slate-900">Shopping information</h2>
            <div className="mt-5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Available shopping options</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {store.delivery_enabled && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><span aria-hidden="true">✓</span> Delivery available</span>}
                {store.pickup_enabled && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><span aria-hidden="true">✓</span> Store pickup</span>}
                {store.return_policy?.trim() && <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"><span aria-hidden="true">✓</span> Returns policy published</span>}
                {(store.contact_phone || store.contact_email) && <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"><span aria-hidden="true">✓</span> Direct store contact</span>}
                {Object.values(productRatings).some(rating => rating.count > 0) && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"><span aria-hidden="true">★</span> Customer reviews</span>}
                {!store.delivery_enabled && !store.pickup_enabled && <span className="text-xs text-slate-500">Contact the seller to confirm delivery or collection options.</span>}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h3 className="text-base font-black text-slate-900">Contact the store</h3>
            <div className="mt-4 space-y-3">
              {store.contact_phone && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone</p><a href={"tel:"+store.contact_phone} className="mt-1 inline-flex font-semibold text-slate-800 hover:underline">{store.contact_phone}</a></div>}
              {store.contact_email && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email</p><a href={"mailto:"+store.contact_email} className="mt-1 inline-flex break-all font-semibold text-slate-800 hover:underline">{store.contact_email}</a></div>}
              {store.business_address && <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Business / collection address</p><p className="mt-1 whitespace-pre-line text-sm font-medium leading-6 text-slate-700">{store.business_address}</p></div>}
              {!store.contact_phone && !store.contact_email && !store.business_address && <p className="text-sm text-slate-500">The store has not published contact details yet.</p>}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {store.contact_phone && <a href={"tel:"+store.contact_phone} className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-bold text-white" style={{backgroundColor:primary}}>Call store</a>}
              {store.contact_phone && /^(?:\+?220)?\d{7,8}$/.test(store.contact_phone.replace(/[\s()-]/g,"")) && <a target="_blank" rel="noreferrer" href={"https://wa.me/"+store.contact_phone.replace(/\D/g,"").replace(/^0/,"220")} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">WhatsApp</a>}
              {store.contact_email && <a href={"mailto:"+store.contact_email} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">Email store</a>}
            </div>
          </div>
        </div>
        {(store.return_policy || store.terms) && <div className="mt-4 grid gap-4 md:grid-cols-2">
          {store.return_policy && <details className="rounded-2xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer font-bold text-slate-800">Returns and refunds</summary><p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{store.return_policy}</p></details>}
          {store.terms && <details className="rounded-2xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer font-bold text-slate-800">Terms and conditions</summary><p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">{store.terms}</p></details>}
        </div>}
      </div>
    </section>
    </>}
    {page === "home" && <section className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em]" style={{color:accent}}>Featured</p><h2 className={`mt-2 text-3xl ${isClassic ? "font-serif font-medium" : "font-black"}`}>{isClassic ? "Featured Products" : "Popular products"}</h2></div><a href={"/shop/"+store.slug+"/products"} className="text-sm font-bold underline" style={{color:primary}}>View all products</a></div>
      <div className={`mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 ${isBold ? "sm:grid-cols-2 lg:grid-cols-3" : isMinimal ? "sm:grid-cols-3 lg:grid-cols-4" : isClassic ? "sm:grid-cols-3 lg:grid-cols-4" : isModern ? "sm:grid-cols-2 lg:grid-cols-3" : isElectric ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-3 lg:grid-cols-4"}`}>{products.slice(0,4).map((product,index) => {
        const hasSizes = hasProductOptions(product.attributes);
        const inCart = cart[product.id] ?? 0;
        const category = productCategory(product);
        const rating = productRatings[product.id];
        return <article key={product.id} className={`group min-w-0 overflow-hidden transition duration-500 ${isClassic ? (atelierCardStyle === "framed" ? "border shadow-sm hover:-translate-y-1 hover:shadow-xl" : atelierCardStyle === "minimal" ? "border-b hover:opacity-95" : "shadow-none hover:-translate-y-1") : `rounded-2xl border-2 ${isBold ? "bg-[#111] text-white shadow-xl hover:shadow-2xl" : "bg-white shadow-sm hover:-translate-y-1 hover:shadow-lg"}`} ${isMosaic && index === 0 ? "col-span-2 sm:col-span-2 lg:col-span-2" : ""}`} style={{borderColor:isClassic?accent+"55":primary,color:primary,backgroundColor:isClassic?background:undefined}}>
          <div className="relative overflow-hidden" style={isBold?{backgroundColor:background}:undefined}>
            <a href={"/shop/"+store.slug+"/"+product.slug} aria-label={"View "+product.name} className={`relative block w-full overflow-hidden ${isClassic ? "aspect-[4/5]" : "aspect-square"}`}>
              {product.images?.[0] ? <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-500 group-hover:scale-[1.04]" /> : <div className="grid h-full place-items-center bg-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">Image coming soon</div>}
            </a>
            <div className="absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-3 sm:top-3">
              {inCart > 0 && <span className="rounded-md bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-800 shadow-sm">In cart · {inCart}</span>}
              {product.stock_quantity <= 0 && <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white">Sold out</span>}
              {product.stock_quantity > 0 && product.stock_quantity <= 5 && <span className="rounded-md bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800">Only {product.stock_quantity} left</span>}
              {(rating?.average ?? 0) >= 4.5 && (rating?.count ?? 0) >= 2 && <span className="rounded-md bg-amber-400 px-2 py-1 text-[10px] font-black text-slate-950 shadow-sm">TOP RATED</span>}
            </div>
            {!editorMode && !hasSizes && product.stock_quantity > 0 && <button type="button" aria-label={"Add "+product.name+" to cart"} onClick={() => setCart(current => ({ ...current, [product.id]: Math.min(product.stock_quantity, (current[product.id] ?? 0) + 1) }))} className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-900 shadow-lg transition hover:scale-110 hover:text-white sm:bottom-3 sm:right-3 sm:h-11 sm:w-11" onMouseEnter={event => {event.currentTarget.style.backgroundColor=primary;}} onMouseLeave={event => {event.currentTarget.style.backgroundColor="#ffffff";}}><ShoppingCart size={18} strokeWidth={2.2}/></button>}
          </div>
          <div className={`p-3 sm:p-4 ${isBold ? "bg-[#111] text-white" : isClassic ? (atelierCardStyle === "framed" ? "border-t" : "") : isMinimal ? "bg-white" : isModern ? "bg-white" : ""}`} style={isClassic?{backgroundColor:background,color:primary,borderColor:accent+"55"}:isBold?{backgroundColor:background,color:primary}:undefined}>
            <div className="mb-2 flex min-h-4 items-center justify-between gap-2">
              <p className="truncate text-[10px] font-bold uppercase tracking-[.12em] text-slate-400">{category || "General"}</p>
              {product.stock_quantity > 5 && <span className="shrink-0 text-[10px] font-semibold text-emerald-700">In stock</span>}
            </div>
            <a href={"/shop/"+store.slug+"/"+product.slug} className={`line-clamp-2 min-h-10 text-[13px] leading-5 transition hover:opacity-65 sm:text-sm ${isBold ? "font-black uppercase tracking-tight text-white" : isClassic ? "font-serif text-[#49313a]" : isElectric ? "font-black uppercase tracking-tight text-slate-900" : isMinimal ? "font-medium text-slate-900" : isModern ? "font-semibold text-slate-900" : "font-semibold text-slate-900"}`} style={isBold?{color:primary}:undefined}>{product.name}</a>
            {rating && rating.count > 0 && (isClassic ? <div className={`mt-2 flex items-center gap-2 text-[10px] ${atelierReviewStyle === "pill" ? "w-fit rounded-full px-2.5 py-1" : atelierReviewStyle === "minimal" ? "tracking-wide" : "tracking-[.08em]"}`} style={atelierReviewStyle === "pill" ? {backgroundColor:accent+"22",color:primary} : {color:primary}}><span className="inline-flex items-center gap-0.5" aria-label={`${rating.average.toFixed(1)} out of 5 stars`}>{[1,2,3,4,5].map(star=><Star key={star} size={10} fill={star<=Math.round(rating.average)?"currentColor":"none"} strokeWidth={1.5} style={{color:accent}}/>)}</span><span className="font-semibold">{rating.average.toFixed(1)}</span><span className="opacity-65">· {rating.count} customer {rating.count===1?"review":"reviews"}</span></div> : <div className="mt-1.5 flex items-center gap-1.5 text-[11px]"><span className="inline-flex items-center gap-1 font-black text-amber-600"><Star size={12} fill="currentColor"/>{rating.average.toFixed(1)}</span><span className="text-slate-400">({rating.count} {rating.count===1?"review":"reviews"})</span></div>)}
            <div className={`mt-3 flex flex-wrap items-end justify-between gap-2 border-t pt-3 ${isBold ? "border-white/20" : "border-slate-100"}`} style={isBold?{borderColor:primary+"33"}:undefined}>
              <div className="min-w-0"><p className={`text-[10px] font-medium uppercase tracking-wider ${isBold ? "" : "text-slate-400"}`} style={isElectric?{color:"#f97316"}:isBold?{color:accent}:undefined}>Price</p><p className="mt-0.5 text-base font-black tracking-tight sm:text-lg" style={{color:isBold?primary:"#0f172a"}}>{money(Number(product.price))}</p></div>
              {hasSizes ? <a href={"/shop/"+store.slug+"/"+product.slug} className="rounded-lg px-3 py-2 text-[10px] font-bold text-white transition hover:brightness-110 sm:text-xs" style={{backgroundColor:primary}}>Options</a> : <a href={"/shop/"+store.slug+"/"+product.slug} className="rounded-lg border px-3 py-2 text-[10px] font-bold transition hover:opacity-75 sm:text-xs" style={{borderColor:isElectric ? "#f97316" : accent,color:primary}}>Details</a>}
            </div>
          </div>
        </article>;
      })}</div>
    </section>}
    <footer id="footer" onClick={editorMode ? () => onSelectSection?.("footer") : undefined} className={"border-t px-5 py-10 sm:px-8 sm:py-12 " + (editorMode ? "cursor-pointer " : "") + selectedClass("footer")} style={{backgroundColor:footerBackground,color:footerText,borderColor:accent,borderTopWidth:3}}>
      {isClassic ? <div className={`mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_.8fr_1fr_1.1fr] lg:gap-12 ${isClassic ? "py-3" : ""}`}>
        <div className="min-w-0">
          <a href={"/shop/"+store.slug} className="inline-flex items-center gap-3">
            {store.logo_url ? <Image src={store.logo_url} alt={store.name+" logo"} width={160} height={56} sizes="160px" className="h-12 w-auto max-w-40 rounded-sm bg-white p-1 object-contain"/> : <span className="grid h-11 w-11 shrink-0 place-items-center border text-base font-serif" style={{color:footerText,borderColor:accent}}>{store.name.slice(0,1).toUpperCase()}</span>}
            <span className={`min-w-0 text-lg tracking-wide ${isClassic?"font-serif sm:text-xl":"font-bold"}`}>{store.name}</span>
          </a>
          <p className={"mt-5 max-w-sm text-sm leading-7 "+footerMuted}>{content.tagline?.trim() || store.description?.trim() || "Thoughtfully selected products, made for your everyday."}</p>
          {(store.verified_business || store.trusted_seller || trustedSeller) && <div className="mt-5 flex flex-wrap gap-2">{store.verified_business && <span className="border px-3 py-1.5 text-[10px] uppercase tracking-wider" style={{borderColor:accent,color:footerText}}>Verified business</span>}{(store.trusted_seller || trustedSeller) && <span className="border px-3 py-1.5 text-[10px] uppercase tracking-wider" style={{borderColor:accent,color:footerText}}>Trusted seller</span>}</div>}
        </div>
        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-[.22em]" style={{color:footerText}}>Explore</h2>
          <div className={"mt-5 flex flex-col items-start gap-3 text-sm "+footerMuted}>{nav.map(item=><a key={item.label} href={item.href} className="transition hover:opacity-60">{item.label}</a>)}<a href={"/shop/"+store.slug+"/cart"} className="transition hover:opacity-60">Shopping bag</a></div>
          <div className={"mt-5 space-y-2 text-xs "+footerSubtle}>{store.delivery_enabled && <p>Delivery available</p>}{store.pickup_enabled && <p>Collection available</p>}<a href={"/shop/"+store.slug+"/about"} className="inline-block underline underline-offset-4">Our story</a></div>
        </div>
        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-[.22em]" style={{color:footerText}}>Customer care</h2>
          <div className={"mt-5 flex flex-col items-start gap-3 text-sm "+footerMuted}>{store.contact_phone && <a href={"tel:"+store.contact_phone} className="hover:opacity-60">{store.contact_phone}</a>}{store.contact_email && <a href={"mailto:"+store.contact_email} className="break-all hover:opacity-60">{store.contact_email}</a>}{store.business_address && <p className="max-w-xs leading-6">{store.business_address}</p>}{store.return_policy && <p className="max-w-xs leading-6">Returns: {store.return_policy}</p>}{store.terms && <p className="max-w-xs leading-6">Terms: {store.terms}</p>}{!store.contact_phone && !store.contact_email && !store.business_address && <p className={footerSubtle}>Add your contact details to your store profile.</p>}</div>
        </div>
        <div>
          <h2 className="text-[10px] font-bold uppercase tracking-[.22em]" style={{color:footerText}}>Follow us</h2>
          <p className={"mt-5 max-w-xs text-sm leading-6 "+footerMuted}>Follow {store.name} for new arrivals, updates and more.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {store.social_links?.instagram && <a href={store.social_links.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-10 w-10 place-items-center border transition hover:-translate-y-0.5" style={{color:footerText,borderColor:accent}}><Instagram size={17}/></a>}
            {store.social_links?.facebook && <a href={store.social_links.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-10 w-10 place-items-center border transition hover:-translate-y-0.5" style={{color:footerText,borderColor:accent}}><Facebook size={17}/></a>}
            {store.social_links?.youtube && <a href={store.social_links.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="grid h-10 w-10 place-items-center border transition hover:-translate-y-0.5" style={{color:footerText,borderColor:accent}}><Youtube size={17}/></a>}
            {store.social_links?.website && <a href={store.social_links.website} target="_blank" rel="noopener noreferrer" aria-label="Website" className="grid h-10 w-10 place-items-center border transition hover:-translate-y-0.5" style={{color:footerText,borderColor:accent}}><Globe size={17}/></a>}
            {store.social_links?.whatsapp && <a href={store.social_links.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid h-10 w-10 place-items-center border transition hover:-translate-y-0.5" style={{color:footerText,borderColor:accent}}><MessageCircle size={17}/></a>}
          </div>
          {!store.social_links || !Object.values(store.social_links).some(Boolean) ? <p className={"mt-3 text-xs "+footerSubtle}>Add Instagram, Facebook, YouTube, website or WhatsApp links to display them here.</p> : <div className={"mt-3 space-y-1 text-xs "+footerSubtle}>{store.social_links.instagram && <p>Instagram</p>}{store.social_links.facebook && <p>Facebook</p>}{store.social_links.youtube && <p>YouTube</p>}</div>}
        </div>
      </div> : <div className="mx-auto grid max-w-6xl gap-9 sm:grid-cols-2 lg:grid-cols-[1.2fr_.8fr_1fr] lg:gap-12">
        <div className="min-w-0"><div className="flex items-center gap-3">{store.logo_url ? <Image src={store.logo_url} alt={store.name+" logo"} width={144} height={52} sizes="144px" className="h-11 w-auto max-w-36 rounded-lg border border-slate-200 bg-white p-1 object-contain"/> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-base font-black" style={{color:primary}}>{store.name.slice(0,1).toUpperCase()}</span>}<span className="min-w-0 truncate text-base font-bold tracking-tight">{store.name}</span></div>
          <p className={"mt-4 max-w-sm text-sm leading-6 "+footerMuted}>{content.tagline?.trim() || store.description?.trim() || "Discover our collection and shop directly with us."}</p>
          {(store.verified_business || store.trusted_seller || trustedSeller) && <div className="mt-4 flex flex-wrap gap-2">{store.verified_business && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">Verified Business</span>}{(store.trusted_seller || trustedSeller) && <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-800">Trusted Seller</span>}</div>}
        </div>
        <div><h2 className="text-xs font-bold uppercase tracking-[.16em]" style={{color:footerText}}>Explore</h2><div className={"mt-4 flex flex-col items-start gap-3 text-sm "+footerMuted}>{nav.map(item=><a key={item.label} href={item.href} className="transition hover:underline" style={{textDecorationColor:primary}}>{item.label}</a>)}<a href={"/shop/"+store.slug+"/cart"} className="transition hover:underline" style={{textDecorationColor:primary}}>Your cart</a></div>
          {(store.delivery_enabled || store.pickup_enabled) && <div className={"mt-5 flex flex-wrap gap-2 text-[11px] font-medium "+footerMuted}>{store.delivery_enabled && <span className="rounded-full border px-3 py-1.5" style={{borderColor:accent}}>Delivery available</span>}{store.pickup_enabled && <span className="rounded-full border px-3 py-1.5" style={{borderColor:accent}}>Store pickup</span>}</div>}
        </div>
        <div><h2 className="text-xs font-bold uppercase tracking-[.16em]" style={{color:footerText}}>Get in touch</h2><div className={"mt-4 flex flex-col items-start gap-3 text-sm "+footerMuted}>{store.contact_phone && <a href={"tel:"+store.contact_phone}>{store.contact_phone}</a>}{store.contact_email && <a href={"mailto:"+store.contact_email} className="break-all">{store.contact_email}</a>}{store.business_address && <p className="max-w-xs leading-6">{store.business_address}</p>}{!store.contact_phone && !store.contact_email && !store.business_address && <p className={"text-sm "+footerSubtle}>Contact details will appear here when added by the store.</p>}</div>
          <div className="mt-5 flex flex-wrap gap-2">{store.social_links?.website && <a href={store.social_links.website} target="_blank" rel="noopener noreferrer" aria-label="Website" className="grid h-9 w-9 place-items-center rounded-full border" style={{color:footerText,borderColor:accent}}><Globe size={16}/></a>}{store.social_links?.instagram && <a href={store.social_links.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-9 w-9 place-items-center rounded-full border" style={{color:footerText,borderColor:accent}}><Instagram size={16}/></a>}{store.social_links?.facebook && <a href={store.social_links.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-9 w-9 place-items-center rounded-full border" style={{color:footerText,borderColor:accent}}><Facebook size={16}/></a>}{store.social_links?.youtube && <a href={store.social_links.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="grid h-9 w-9 place-items-center rounded-full border" style={{color:footerText,borderColor:accent}}><Youtube size={16}/></a>}{store.social_links?.whatsapp && <a href={store.social_links.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid h-9 w-9 place-items-center rounded-full border" style={{color:footerText,borderColor:accent}}><MessageCircle size={16}/></a>}</div>
        </div>
      </div>}
      <div className={"mx-auto mt-9 border-t pt-5 text-center text-[11px] "+footerSubtle} style={{borderColor:accent}}>
        <span>© {new Date().getFullYear()} {store.name}. All rights reserved.</span>
      </div>
    </footer>
  </main>;
}
