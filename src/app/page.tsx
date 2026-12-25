import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { ArrowRight, Check, ChevronDown } from "lucide-react";

// Store discovery depends on Supabase at request time; do not prerender without runtime credentials.
export const dynamic = "force-dynamic";

const benefits = [
  { title: "A storefront that feels like your brand", text: "Choose a storefront design, add your logo and use your brand colours.", image: "photo-1441986300917-64674bd600d8", alt: "Clothing boutique with a curated rail of garments" },
  { title: "Products customers can explore", text: "Show clear product photos, descriptions, prices, sizes and colour options.", image: "photo-1608248543803-ba4f8c70ae0b", alt: "Skincare products arranged for an online shop" },
  { title: "Orders in one dashboard", text: "Review incoming orders and keep your products and stock organised.", image: "https://drive.google.com/thumbnail?id=1uk2bV1LwrUUG_ghbsJrvxRBST-cAovcj&sz=w1800", alt: "Vendora merchant reviewing orders in the dashboard" }
];

const steps = [
  { n: "01", t: "Create your store", d: "Register, choose your store name and set up your business profile." },
  { n: "02", t: "Add your products", d: "Upload product photos, descriptions, prices and available options." },
  { n: "03", t: "Publish and share", d: "Preview your storefront, publish it and share your store link with customers." }
];

const faqs = [
  { q: "Do I need technical skills to use Vendora?", a: "No. Vendora is designed to let you set up and manage your storefront through a dashboard, without writing code." },
  { q: "Can I use my own business branding?", a: "Yes. You can add your logo, business details and brand colours, then choose a storefront design." },
  { q: "How much does Vendora cost?", a: "Creating and running a Vendora store is free, with no monthly subscription or trial period. Vendora earns a 7.5% commission on the product subtotal of successful online orders, deducted from the vendor’s proceeds. Delivery charges are excluded." },
  { q: "How do customers receive their orders?", a: "You can configure delivery zones and charges for your store. Customers can select an available delivery option during ordering." },
  { q: "How are online payments handled?", a: "Online payments are processed through the connected ModemPay payment service. Vendora Commission is deducted from the vendor’s proceeds; ModemPay processing charges remain separate." },
  { q: "Are there monthly fees or trials?", a: "No. Vendora has no monthly subscription and no trial period. You can use the platform for free and Vendora earns only when you make sales through eligible online orders." }
];

function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" aria-label="Vendora home" className="inline-flex items-center">
    <Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className={compact ? "h-11 w-auto object-contain" : "h-14 w-auto object-contain"} />
  </Link>;
}

function StorePreview() {
  return <div className="relative mx-auto w-full max-w-[650px]">
    <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-[#e8e4dc] shadow-[0_24px_60px_-32px_rgba(7,23,70,.35)] sm:aspect-[6/5]">
      <Image
        src="https://drive.google.com/thumbnail?id=1XXs3-6viKLUUZCIAZD7GFeVeViQ1D3Ej&sz=w1800"
        alt="Gambian woman entrepreneur selling colourful fabrics in her textile shop"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 55vw"
        unoptimized
        className="object-cover object-center"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071746]/85 via-[#071746]/35 to-transparent px-5 pb-5 pt-20 sm:px-7 sm:pb-7">
        <p className="text-xs font-semibold uppercase tracking-[.14em] text-blue-100">Made in The Gambia</p>
        <p className="mt-1 text-xl font-semibold text-white sm:text-2xl">Local businesses. Bigger reach.</p>
      </div>
    </div>
  </div>;
}


function DashboardPreview() {
  return <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-8 sm:pb-16">
    <div className="grid items-center gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
      <div className="max-w-md">
        <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#0755e8]">Your business, organised</p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Manage your store from one dashboard.</h2>
        <p className="mt-4 text-base leading-7 text-[#53617d]">Keep track of products, review customer orders and see how your store is performing without juggling different tools.</p>
        <ul className="mt-5 grid gap-3 text-sm text-[#53617d]">
          {["Manage products and stock","Review and update orders","Monitor sales and store activity"].map(x=><li key={x} className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/>{x}</li>)}
        </ul>
      </div>
      <div className="relative min-h-[300px] overflow-hidden bg-[#e9e5dd] sm:min-h-[390px]">
        <Image src="https://drive.google.com/thumbnail?id=1uk2bV1LwrUUG_ghbsJrvxRBST-cAovcj&sz=w1800" alt="Vendora merchant reviewing orders in the dashboard" fill sizes="(max-width: 1024px) 100vw, 60vw" unoptimized className="object-cover"/>
        <div className="absolute inset-y-5 left-4 right-4 flex items-center justify-center sm:inset-y-8 sm:left-10 sm:right-10">
          <div className="w-full max-w-[560px] border border-[#dce3f0] bg-white/95 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-[#e5eaf3] px-4 py-3"><span className="text-xs font-semibold text-[#071746]">Vendora · Merchant dashboard</span><span className="text-[10px] text-[#0755e8]">BHS Essentials</span></div>
            <div className="grid grid-cols-[86px_1fr] sm:grid-cols-[120px_1fr]">
              <aside className="space-y-2 border-r border-[#e5eaf3] p-3">{["Overview","Products","Orders","Settings"].map((x,i)=><p key={x} className={`px-1 py-1.5 text-[9px] ${i===0?"bg-blue-50 font-semibold text-[#0755e8]":"text-[#68758d]"}`}>{x}</p>)}</aside>
              <div className="min-w-0 p-3 sm:p-4"><p className="text-sm font-semibold text-[#071746]">Store overview</p><div className="mt-3 grid grid-cols-3 gap-2">{[["Orders","247"],["Sales","D 1,248,500"],["Visitors","12.4K"]].map(([label,value])=><div key={label} className="border border-[#e5eaf3] p-2"><p className="text-[9px] text-[#68758d]">{label}</p><p className="mt-1 text-xs font-semibold text-[#071746]">{value}</p></div>)}</div><div className="mt-3 grid grid-cols-2 gap-2"><div className="border border-[#e5eaf3] p-2"><p className="text-[9px] font-semibold text-[#071746]">Recent orders</p>{["#ORD-1001 · D 35,000","#ORD-1000 · D 42,500","#ORD-0999 · D 28,000"].map(x=><p key={x} className="mt-2 border-t border-slate-100 pt-2 text-[8px] text-[#53617d]">{x}</p>)}</div><div className="border border-[#e5eaf3] p-2"><p className="text-[9px] font-semibold text-[#071746]">Sales overview</p><div className="mt-4 flex h-14 items-end gap-1">{[25,38,30,54,43,68,58,82,65,94].map((h,i)=><span key={i} className="flex-1 bg-[#0755e8]/70" style={{height:`${h}%`}}/>)}</div></div></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

export default async function Home() {
  const supabase = await createClient();
  const { data: registeredVendors } = await supabase.from("stores")
    .select("id,name,slug,logo_url,category")
    .eq("status","published")
    .order("name",{ascending:true});
  return <main className="min-h-screen overflow-hidden bg-[#ffffff] text-[#071746]">
    <header className="sticky top-0 z-30 border-b border-[#e5eaf3] bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-medium text-[#53617d] md:flex">
          <a href="#features" className="transition hover:text-[#0755e8]">Features</a><a href="#how-it-works" className="transition hover:text-[#0755e8]">How it works</a><a href="#pricing" className="transition hover:text-[#0755e8]">Pricing</a><a href="#faq" className="transition hover:text-[#0755e8]">FAQ</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3"><Link href="/login" className="rounded-xl px-3 py-2.5 text-sm font-extrabold hover:bg-blue-50">Log in</Link><Link href="/signup" className="rounded-lg bg-[#0755e8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700">Get started <ArrowRight className="ml-1 inline" size={15}/></Link></div>
      </div>
    </header>

    <section className="mx-auto grid max-w-7xl items-center gap-9 px-5 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-12 lg:grid-cols-[.9fr_1.1fr] lg:gap-12 lg:py-16">
      <div className="relative z-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#edf3ff] px-4 py-2 text-xs font-semibold uppercase tracking-[.1em] text-[#0755e8]"><span aria-hidden="true">🇬🇲</span> Made for businesses in The Gambia</div>
        <h1 className="max-w-2xl text-[2.8rem] font-semibold leading-[1.04] tracking-[-.045em] sm:text-6xl lg:text-[4.25rem]">Turn your business into an <span className="text-[#0755e8]">online store.</span></h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[#53617d] sm:text-lg sm:leading-8">Create a branded storefront, showcase your products and manage customer orders from one simple dashboard. No coding required.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href="/signup" className="inline-flex items-center justify-center rounded-lg bg-[#0755e8] px-7 py-4 text-center font-semibold text-white transition hover:bg-[#0647c5]">Create your store <ArrowRight className="ml-2" size={17}/></Link><Link href="/login" className="rounded-lg border border-[#dce3f0] bg-white px-7 py-4 text-center font-semibold transition hover:border-blue-200 hover:bg-blue-50">Merchant login</Link></div>
        <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#68758d]"><span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/> No monthly subscription</span><span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/> No coding needed</span><span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/> Prices in dalasi</span></div>
      </div>
      <StorePreview/>
    </section>

    <DashboardPreview/>

    <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-8 sm:pb-16"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[
  {title:"Your own storefront",text:"Build a store that reflects your brand.",image:"photo-1441986300917-64674bd600d8",alt:"Clothing displayed in a boutique"},
  {title:"Product management",text:"Showcase your products beautifully.",image:"photo-1608248543803-ba4f8c70ae0b",alt:"Skincare products arranged on a counter"},
  {title:"Online payments",text:"Take payments securely with ModemPay.",image:"https://drive.google.com/thumbnail?id=1R5M2pTHqtchRio5253cLHvVRIAQQuPsR&sz=w1800",alt:"Gambian small-business owner accepting a ModemPay QR payment"},
  {title:"Delivery and fulfilment",text:"Get orders to customers across The Gambia.",image:"https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=85",alt:"Gambian motorcycle courier preparing a parcel for delivery"}
].map(item=><article key={item.title} className="overflow-hidden border border-[#e5eaf3] bg-white"><div className="relative aspect-[5/3] bg-[#f1f3f6]"><Image src={item.image.startsWith("http") ? item.image : `https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=700&q=82`} alt={item.alt} fill sizes="(max-width: 640px) 100vw, 25vw" unoptimized={item.image.startsWith("https://drive.google.com/")} className="object-cover"/></div><div className="p-4"><h3 className="text-sm font-semibold text-[#071746]">{item.title}</h3><p className="mt-1 text-xs leading-5 text-[#68758d]">{item.text}</p></div></article>)}</div></section>

    <section aria-labelledby="registered-vendors-heading" className="border-y border-[#e9edf5] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Discover local businesses</p>
          <h2 id="registered-vendors-heading" className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Explore stores on Vendora.</h2>
          <p className="mt-2 text-sm leading-6 text-[#68758d]">Browse businesses that have published their Vendora storefronts.</p>
        </div>
        <form action="/vendors" method="get" className="mx-auto mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
          <label htmlFor="vendor-search" className="sr-only">Search vendor name</label>
          <input id="vendor-search" name="q" type="search" placeholder="Search vendor name…" className="min-w-0 flex-1 rounded-xl border border-[#dce3f0] bg-white px-4 py-3 text-sm shadow-sm"/>
          <button type="submit" className="rounded-xl bg-[#0755e8] px-5 py-3 text-sm font-black text-white transition hover:bg-blue-700">Search vendors</button>
        </form>
        {registeredVendors?.length ? <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {registeredVendors.slice(0,20).map(vendor => <Link key={vendor.id} href={"/shop/"+vendor.slug} className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#e5eaf3] bg-white p-3 transition hover:border-blue-200 sm:p-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#e8edf6] bg-white">
              {vendor.logo_url ? <Image src={vendor.logo_url} alt={vendor.name+" logo"} width={48} height={48} unoptimized className="h-full w-full object-contain p-1"/> : <span className="text-lg font-black text-[#0755e8]">{vendor.name.slice(0,1).toUpperCase()}</span>}
            </span>
            <span className="min-w-0"><span className="block truncate text-sm font-black text-[#071746] group-hover:text-[#0755e8]">{vendor.name}</span><span className="mt-1 block text-[10px] font-semibold text-[#748099]">Visit store ↗</span></span>
          </Link>)}
        </div> : <p className="mt-8 rounded-2xl border border-dashed border-[#dce3f0] p-6 text-center text-sm text-[#748099]">Published Vendora stores will appear here.</p>}
        {(registeredVendors?.length ?? 0) > 20 && <div className="mt-7 text-center"><Link href="/vendors" className="inline-flex items-center justify-center rounded-xl border-2 border-[#0755e8] px-6 py-3 text-sm font-black text-[#0755e8] transition hover:bg-blue-50">Show more vendors <ArrowRight className="ml-2" size={16}/></Link></div>}
      </div>
    </section>

    <section id="features" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Everything in one place</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">More than just a product page.</h2><p className="mt-3 text-sm leading-6 text-[#68758d] sm:text-base">The practical tools to bring your business online and stay organised as orders come in.</p></div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">{benefits.map(({title,text,image,alt})=><article key={title} className="overflow-hidden border border-[#e8edf6] bg-white"><div className="relative aspect-[16/9] bg-[#f1f3f6]"><Image src={image.startsWith("http") ? image : `https://images.unsplash.com/${image}?auto=format&fit=crop&w=900&q=82`} alt={alt} fill sizes="(max-width: 768px) 100vw, 33vw" unoptimized={image.startsWith("https://drive.google.com/")} className="object-cover"/></div><div className="p-5"><h3 className="text-base font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#68758d]">{text}</p></div></article>)}</div>
      <div className="mt-5 grid gap-4 md:grid-cols-2"><article className="overflow-hidden border border-[#e8edf6] bg-[#071746] text-white"><div className="relative h-40"><Image src="https://drive.google.com/thumbnail?id=1R5M2pTHqtchRio5253cLHvVRIAQQuPsR&sz=w1800" alt="Customer paying with a bank card" fill sizes="50vw" unoptimized className="object-cover"/></div><div className="p-6 sm:p-8"><h3 className="text-xl font-semibold">Accept online payments</h3><p className="mt-2 max-w-lg text-sm leading-6 text-blue-100/80">Give customers an online payment option through the connected ModemPay payment service. Vendora Commission is deducted from the vendor’s proceeds, not added to the customer’s checkout total.</p></div></article><article className="overflow-hidden border border-[#e8edf6] bg-white"><div className="relative h-40"><Image src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=85" alt="Parcel delivery and fulfilment" fill sizes="50vw" unoptimized className="object-cover"/></div><div className="p-6 sm:p-8"><h3 className="text-xl font-semibold">Set your delivery options</h3><p className="mt-2 max-w-lg text-sm leading-6 text-[#68758d]">Configure delivery zones and charges for your store, so customers can choose an available delivery option when placing an order.</p></div></article></div>
    </section>

    <section id="how-it-works" className="bg-[#f4f7ff] py-16 sm:py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Getting started</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">From idea to online store.</h2></div><p className="max-w-md text-sm leading-6 text-[#68758d]">You bring the products. Vendora gives you the tools to present and manage them online.</p></div><div className="mt-9 grid gap-4 md:grid-cols-3">{steps.map(item=><div key={item.n} className="rounded-2xl border border-[#e5eaf3] bg-white p-6"><span className="text-2xl font-black text-[#0755e8]">{item.n}</span><h3 className="mt-4 font-black">{item.t}</h3><p className="mt-2 text-sm leading-6 text-[#68758d]">{item.d}</p></div>)}</div></div></section>

    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20"><div className="grid items-center gap-10 lg:grid-cols-2"><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Built for local commerce</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Sell with a store that works for your business.</h2><p className="mt-4 max-w-xl text-sm leading-7 text-[#68758d]">Whether you sell fashion, beauty products, electronics or everyday essentials, give customers one clear place to browse your products and place orders.</p><div className="mt-6 grid grid-cols-2 gap-3">{["Fashion and clothing","Beauty and skincare","Electronics and gadgets","Home and everyday goods"].map(x=><div key={x} className="flex items-center gap-2 rounded-xl border border-[#e8edf6] bg-white p-3 text-xs font-extrabold"><Check size={15} className="shrink-0 text-[#0755e8]"/>{x}</div>)}</div></div><div className="relative min-h-[340px] overflow-hidden bg-[#071746] text-white"><Image src="https://drive.google.com/thumbnail?id=1GcbV8DCr2katKIuVxTSU6NchuY5ARScx&sz=w1800" alt="Entrepreneur using a smartphone" fill sizes="50vw" unoptimized className="object-cover opacity-55"/><div className="absolute inset-0 bg-gradient-to-t from-[#071746] via-[#071746]/55 to-transparent"/><div className="absolute bottom-0 left-0 p-7 sm:p-9"><p className="text-xs font-semibold uppercase tracking-[.15em] text-blue-200">Made for mobile</p><h3 className="mt-2 max-w-sm text-2xl font-semibold">Your store goes where your customers are.</h3><p className="mt-3 text-sm leading-7 text-blue-50">Customers can open your storefront on their phones, browse your products and place orders. You can manage your store through your merchant dashboard.</p><p className="mt-5 text-sm font-semibold">Your brand. Your products. Your store.</p></div></div></div></section>

    <section id="pricing" className="bg-[#f5f7fb] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#0755e8]">Straightforward pricing</p>
            <h2 className="mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight text-[#071746] sm:text-4xl">Free to join. Pay only when you sell.</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-[#53617d]">No monthly subscription. No trial countdown. Create your store and start selling.</p>
            <div className="relative mt-7 aspect-[5/4] max-w-md overflow-hidden rounded-xl bg-[#e7eaf0]">
              <Image src="https://drive.google.com/thumbnail?id=1R5M2pTHqtchRio5253cLHvVRIAQQuPsR&sz=w1800" alt="Gambian small-business owner displaying a ModemPay QR payment sign" fill sizes="(max-width: 1024px) 100vw, 35vw" unoptimized className="object-cover"/>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071746]/85 to-transparent px-5 pb-5 pt-16"><p className="text-sm font-semibold text-white">Made for the way Gambians do business.</p></div>
            </div>
          </div>
          <article className="overflow-hidden rounded-xl border border-[#dfe5ef] bg-white shadow-sm">
            <div className="border-b border-[#e5eaf3] px-6 py-6 sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-[#0755e8]">Vendora marketplace</p>
              <div className="mt-3 flex items-baseline gap-3"><span className="text-5xl font-semibold tracking-tight text-[#071746]">D0</span><span className="text-sm text-[#68758d]">monthly subscription</span></div>
              <p className="mt-2 text-sm leading-6 text-[#53617d]">Free account, free storefront and no trial expiry.</p>
            </div>
            <div className="px-6 py-6 sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[.13em] text-[#748099]">Everything included</p>
              <ul className="mt-4 grid gap-x-7 gap-y-3 sm:grid-cols-2">
                {["Branded online storefront","Product sizes and colour variants","Order and inventory management","Customer reviews and ratings","Sales and revenue analytics","Customer receipts","Mobile-friendly dashboard","Customer notifications"].map(item=><li key={item} className="flex items-start gap-3 text-sm leading-6 text-[#53617d]"><span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0755e8]"/>{item}</li>)}
              </ul>
              <div className="mt-7 border-l-2 border-[#0755e8] bg-[#f5f7fb] px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="text-sm font-semibold text-[#071746]">Vendora Commission</p><p className="text-2xl font-semibold tracking-tight text-[#0755e8]">7.5%</p></div>
                <p className="mt-2 text-sm leading-6 text-[#53617d]">7.5% of the product subtotal on successful online orders, deducted from the vendor’s proceeds. Delivery charges are excluded. Customers are not charged this commission. ModemPay processing and payout charges are separate.</p>
              </div>
              <Link href="/signup" className="mt-7 flex items-center justify-center rounded-lg bg-[#0755e8] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#0647c5]">Create your free store <ArrowRight className="ml-2" size={17}/></Link>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section id="faq" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#0755e8]">Good to know</p>
          <h2 className="mt-3 max-w-sm text-3xl font-semibold leading-tight tracking-tight text-[#071746] sm:text-4xl">Frequently asked questions.</h2>
          <p className="mt-4 max-w-sm text-sm leading-7 text-[#68758d]">A few quick answers about setting up your store, accepting payments and selling with Vendora.</p>
          <div className="relative mt-7 hidden aspect-[5/4] overflow-hidden rounded-xl bg-[#e8e4dc] lg:block"><Image src="https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1400&q=85" alt="Gambian textile seller in her shop" fill sizes="30vw" className="object-cover"/></div>
        </div>
        <div className="divide-y divide-[#e5eaf3] border-y border-[#e5eaf3]">
          {faqs.map(f=><details key={f.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#071746]"><span>{f.q}</span><span aria-hidden="true" className="text-xl font-normal leading-none text-[#0755e8] transition-transform group-open:rotate-45">+</span></summary>
            <p className="mt-3 max-w-3xl pr-8 text-sm leading-7 text-[#68758d]">{f.a}</p>
          </details>)}
        </div>
      </div>
    </section>

    <section className="mx-5 mb-14 overflow-hidden rounded-xl bg-[#071746] sm:mx-8 sm:mb-20">
      <div className="relative mx-auto max-w-7xl">
        <div className="absolute inset-0 opacity-25"><Image src="https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1400&q=85" alt="" fill sizes="100vw" className="object-cover object-center"/></div>
        <div className="relative flex flex-col items-start justify-between gap-6 px-6 py-12 sm:flex-row sm:items-center sm:px-10 sm:py-16">
          <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-blue-200">Your next step starts here</p><h2 className="mt-3 max-w-xl text-3xl font-semibold leading-tight text-white sm:text-4xl">Ready to put your business online?</h2><p className="mt-3 text-sm leading-6 text-blue-100">Create your free store and start selling.</p></div>
          <Link href="/signup" className="inline-flex shrink-0 items-center rounded-lg bg-white px-6 py-4 text-sm font-semibold text-[#071746] transition hover:bg-blue-50">Create your store <ArrowRight className="ml-2" size={17}/></Link>
        </div>
      </div>
    </section>
    <footer className="border-t border-[#e9edf5] bg-white py-7"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 text-xs font-semibold text-[#748099] sm:flex-row sm:px-8"><div className="flex items-center gap-3"><Brand compact/><span>© {new Date().getFullYear()} Vendora.gm</span></div><span>Made for businesses in The Gambia.</span></div></footer>
  </main>;
}
