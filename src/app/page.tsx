import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { ArrowRight, Check, Palette, Package, ShoppingBag, CreditCard, BarChart3, Smartphone, Truck, Store, ShieldCheck, ChevronDown } from "lucide-react";

// Store discovery depends on Supabase at request time; do not prerender without runtime credentials.
export const dynamic = "force-dynamic";

const benefits = [
  { icon: Palette, title: "A storefront that feels like your brand", text: "Choose a storefront design, add your logo and use your brand colours." },
  { icon: Package, title: "Products customers can explore", text: "Show clear product photos, descriptions, prices, sizes and colour options." },
  { icon: ShoppingBag, title: "Orders in one dashboard", text: "Review incoming orders and keep your products and stock organised." }
];

const steps = [
  { n: "01", t: "Create your store", d: "Register, choose your store name and set up your business profile." },
  { n: "02", t: "Add your products", d: "Upload product photos, descriptions, prices and available options." },
  { n: "03", t: "Publish and share", d: "Preview your storefront, publish it and share your store link with customers." }
];

const faqs = [
  { q: "Do I need technical skills to use Vendora?", a: "No. Vendora is designed to let you set up and manage your storefront through a dashboard, without writing code." },
  { q: "Can I use my own business branding?", a: "Yes. You can add your logo, business details and brand colours, then choose a storefront design." },
  { q: "How much does Vendora cost?", a: "The Standard plan is D500 per month after the 14-day free trial. Online payments have a 1.75% Vendora Commission, calculated on the product subtotal and deducted from the vendor’s proceeds. Customers do not pay this commission. Delivery charges are excluded." },
  { q: "How do customers receive their orders?", a: "You can configure delivery zones and charges for your store. Customers can select an available delivery option during ordering." },
  { q: "How are online payments handled?", a: "Online payments are processed through the connected ModemPay payment service. Vendora Commission is deducted from the vendor’s proceeds; ModemPay processing charges remain separate." },
  { q: "Can I cancel my subscription?", a: "You can stop using the service. Monthly renewals are currently paid by invoice; automatic recurring debit is not enabled." }
];

function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" aria-label="Vendora home" className="inline-flex items-center">
    <Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className={compact ? "h-11 w-auto object-contain" : "h-14 w-auto object-contain"} />
  </Link>;
}

function StorePreview() {
  return <div className="relative mx-auto w-full max-w-[570px]">
    <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-blue-100 via-blue-50 to-blue-300 opacity-70 blur-2xl" />
    <div className="relative overflow-hidden rounded-[1.6rem] border border-[#e2e8f4] bg-white shadow-[0_28px_80px_-32px_rgba(16,35,79,.35)]">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#0755e8] text-xs font-black text-white">B</span><span className="text-sm font-black text-[#071746]">Your Store</span></div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-extrabold text-[#0755e8]">STORE PREVIEW</span>
      </div>
      <div className="relative h-[210px] overflow-hidden bg-[#eaf1ff] sm:h-[250px]">
        <div role="img" aria-label="Modern fashion boutique storefront inspiration" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85)" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071746]/80 via-[#071746]/20 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white"><p className="text-[10px] font-black uppercase tracking-[.2em] text-blue-200">New collection</p><p className="mt-2 max-w-[240px] text-3xl font-black leading-tight">Find your<br/>everyday style.</p><span className="mt-3 inline-block rounded-lg bg-white px-3 py-2 text-[10px] font-black text-[#071746]">EXPLORE PRODUCTS</span></div>
      </div>
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between"><p className="text-sm font-black text-[#071746]">Featured products</p><span className="text-[10px] font-bold text-[#0755e8]">View all</span></div>
        <div className="grid grid-cols-3 gap-3">
          {[{name:"Everyday tote",price:"D850",img:"photo-1547949003-9792a18a2601"},{name:"Classic trainers",price:"D1,450",img:"photo-1542291026-7eec264c27ff"},{name:"Weekend look",price:"D1,200",img:"photo-1529139574466-a303027c1d8b"}].map(p=><div key={p.name}><div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-slate-100"><div role="img" aria-label={p.name} className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(https://images.unsplash.com/${p.img}?auto=format&fit=crop&w=400&q=75)` }} /></div><p className="mt-2 truncate text-[10px] font-bold text-[#071746]">{p.name}</p><p className="text-[10px] font-black text-[#0755e8]">{p.price}</p></div>)}
        </div>
      </div>
    </div>
    <div className="absolute -bottom-5 -right-2 rounded-xl border border-blue-100 bg-white px-4 py-3 shadow-xl sm:-right-5"><p className="text-[10px] font-bold text-[#64718a]">Your business, online</p><p className="text-sm font-black text-[#071746]">Your own storefront</p></div>
  </div>;
}


function DashboardPreview() {
  return <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
    <div className="grid items-center gap-9 rounded-[1.8rem] border border-[#e5eaf3] bg-white p-5 shadow-[0_22px_70px_-42px_rgba(16,35,79,.35)] sm:p-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
      <div className="max-w-md">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Your business, organised</p>
        <h2 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl">Manage your store from one dashboard.</h2>
        <p className="mt-4 text-sm leading-7 text-[#68758d]">Keep track of products, review customer orders and see how your store is performing without juggling different tools.</p>
        <ul className="mt-5 grid gap-3 text-sm font-bold text-[#53617d]">
          {["Manage products and stock","Review and update orders","Monitor sales and store activity"].map(x=><li key={x} className="flex items-center gap-2"><Check size={17} className="text-[#0755e8]"/>{x}</li>)}
        </ul>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e5eaf3] bg-[#f7f9fd]">
        <div className="flex items-center justify-between border-b border-[#e5eaf3] bg-white px-4 py-3">
          <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#0755e8]"/><span className="text-xs font-black text-[#071746]">Merchant dashboard</span></div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[9px] font-black text-[#0755e8]">STORE CONTROL</span>
        </div>
        <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[145px_1fr]">
          <aside className="space-y-2 border-r border-[#e5eaf3] bg-white p-3">
            {["Overview","Products","Orders","Store design","Settings"].map((x,i)=><div key={x} className={`rounded-lg px-2 py-2 text-[10px] font-bold ${i===0?"bg-blue-50 text-[#0755e8]":"text-[#78849a]"}`}>{x}</div>)}
          </aside>
          <div className="min-w-0 p-3 sm:p-4">
            <div className="flex items-center justify-between"><div><p className="text-[9px] font-bold text-[#8994a8]">YOUR STORE</p><p className="mt-1 text-sm font-black text-[#071746]">Store overview</p></div><span className="rounded-lg bg-white px-2 py-1 text-[9px] font-bold text-[#68758d]">This month</span></div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[["Orders","Manage incoming orders"],["Products","Update your catalogue"]].map(([a,b])=><div key={a} className="rounded-xl border border-[#e5eaf3] bg-white p-3"><p className="text-[10px] font-bold text-[#8994a8]">{a}</p><p className="mt-2 text-xs font-black text-[#071746]">{b}</p><div className="mt-3 h-1.5 rounded-full bg-[#e9eef8]"><div className="h-1.5 w-2/3 rounded-full bg-[#0755e8]"/></div></div>)}
            </div>
            <div className="mt-3 rounded-xl border border-[#e5eaf3] bg-white p-3">
              <div className="flex items-center justify-between"><p className="text-[10px] font-black text-[#071746]">Recent activity</p><span className="text-[9px] font-bold text-[#0755e8]">View orders</span></div>
              {["New customer order","Product details updated","Storefront published"].map((x,i)=><div key={x} className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2"><span className={`h-2 w-2 rounded-full ${i===0?"bg-[#0755e8]":"bg-[#0755e8]"}`}/><span className="text-[9px] font-semibold text-[#68758d]">{x}</span></div>)}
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
    <header className="sticky top-0 z-30 border-b border-[#071746]/[0.07] bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-bold text-[#53617d] md:flex">
          <a href="#features" className="transition hover:text-[#0755e8]">Features</a><a href="#how-it-works" className="transition hover:text-[#0755e8]">How it works</a><a href="#pricing" className="transition hover:text-[#0755e8]">Pricing</a><a href="#faq" className="transition hover:text-[#0755e8]">FAQ</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3"><Link href="/login" className="rounded-xl px-3 py-2.5 text-sm font-extrabold hover:bg-blue-50">Log in</Link><Link href="/signup" className="rounded-xl bg-[#0755e8] px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-700">Get started <ArrowRight className="ml-1 inline" size={15}/></Link></div>
      </div>
    </header>

    <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16 lg:grid-cols-[.9fr_1.1fr] lg:gap-14 lg:py-24">
      <div className="relative z-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-black uppercase tracking-[.12em] text-[#0755e8]"><span className="h-2 w-2 rounded-full bg-[#0755e8]"/> Made for businesses in The Gambia</div>
        <h1 className="max-w-2xl text-[2.8rem] font-black leading-[1.02] tracking-[-.055em] sm:text-6xl lg:text-[4.45rem]">Turn your business into an <span className="text-[#0755e8]">online store.</span></h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-[#58657e] sm:text-lg sm:leading-8">Create a branded storefront, showcase your products and manage customer orders from one simple dashboard. No coding required.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href="/signup" className="inline-flex items-center justify-center rounded-xl bg-[#0755e8] px-7 py-4 text-center font-black text-white shadow-lg shadow-blue-900/10 transition hover:-translate-y-0.5 hover:bg-[#0647c5]">Create your store <ArrowRight className="ml-2" size={17}/></Link><Link href="/login" className="rounded-xl border border-[#dce3f0] bg-white px-7 py-4 text-center font-extrabold transition hover:border-blue-200 hover:bg-blue-50">Merchant login</Link></div>
        <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#68758d]"><span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/> 14-day free trial</span><span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/> No coding needed</span><span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8]"/> Prices in dalasi</span></div>
      </div>
      <StorePreview/>
    </section>

    <DashboardPreview/>

    <section className="border-y border-[#e9edf5] bg-white py-8"><div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 text-center sm:grid-cols-4 sm:px-8"><div><Store className="mx-auto text-[#0755e8]" size={22}/><p className="mt-2 text-xs font-extrabold text-[#53617d]">Your own storefront</p></div><div><Package className="mx-auto text-[#0755e8]" size={22}/><p className="mt-2 text-xs font-extrabold text-[#53617d]">Product management</p></div><div><CreditCard className="mx-auto text-[#0755e8]" size={22}/><p className="mt-2 text-xs font-extrabold text-[#53617d]">Online payments</p></div><div><BarChart3 className="mx-auto text-[#0755e8]" size={22}/><p className="mt-2 text-xs font-extrabold text-[#53617d]">Sales overview</p></div></div></section>

    <section aria-labelledby="registered-vendors-heading" className="border-y border-[#e9edf5] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Discover local businesses</p>
          <h2 id="registered-vendors-heading" className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Explore stores on Vendora.</h2>
          <p className="mt-2 text-sm leading-6 text-[#68758d]">Browse businesses that have published their Vendora storefronts.</p>
        </div>
        <form action="/vendors" method="get" className="mx-auto mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
          <label htmlFor="vendor-search" className="sr-only">Search vendor name</label>
          <input id="vendor-search" name="q" type="search" placeholder="Search vendor name…" className="min-w-0 flex-1 rounded-xl border border-[#dce3f0] bg-white px-4 py-3 text-sm shadow-sm"/>
          <button type="submit" className="rounded-xl bg-[#0755e8] px-5 py-3 text-sm font-black text-white transition hover:bg-blue-700">Search vendors</button>
        </form>
        {registeredVendors?.length ? <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {registeredVendors.slice(0,20).map(vendor => <Link key={vendor.id} href={"/shop/"+vendor.slug} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-[#e8edf6] bg-[#ffffff] p-3 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-4">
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
      <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Everything in one place</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">More than just a product page.</h2><p className="mt-3 text-sm leading-6 text-[#68758d] sm:text-base">The practical tools to bring your business online and stay organised as orders come in.</p></div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">{benefits.map(({icon:Icon,title,text},i)=><article key={title} className="rounded-2xl border border-[#e8edf6] bg-white p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"><div className={`grid h-11 w-11 place-items-center rounded-xl ${i===1?"bg-blue-50 text-[#0755e8]":"bg-blue-50 text-[#0755e8]"}`}><Icon size={21}/></div><h3 className="mt-5 text-lg font-black">{title}</h3><p className="mt-2 text-sm leading-6 text-[#68758d]">{text}</p></article>)}</div>
      <div className="mt-5 grid gap-4 md:grid-cols-2"><article className="rounded-2xl bg-[#071746] p-6 text-white sm:p-8"><div className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-blue-200"><CreditCard size={22}/></div><h3 className="mt-5 text-xl font-black">Accept online payments</h3><p className="mt-2 max-w-lg text-sm leading-6 text-blue-100/80">Give customers an online payment option through the connected ModemPay payment service. Vendora Commission is deducted from the vendor’s proceeds, not added to the customer’s checkout total.</p></article><article className="rounded-2xl border border-[#e8edf6] bg-white p-6 sm:p-8"><div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-[#0755e8]"><Truck size={22}/></div><h3 className="mt-5 text-xl font-black">Set your delivery options</h3><p className="mt-2 max-w-lg text-sm leading-6 text-[#68758d]">Configure delivery zones and charges for your store, so customers can choose an available delivery option when placing an order.</p></article></div>
    </section>

    <section id="how-it-works" className="bg-[#f4f7ff] py-16 sm:py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Getting started</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">From idea to online store.</h2></div><p className="max-w-md text-sm leading-6 text-[#68758d]">You bring the products. Vendora gives you the tools to present and manage them online.</p></div><div className="mt-9 grid gap-4 md:grid-cols-3">{steps.map(item=><div key={item.n} className="rounded-2xl border border-[#e5eaf3] bg-white p-6"><span className="text-2xl font-black text-[#0755e8]">{item.n}</span><h3 className="mt-4 font-black">{item.t}</h3><p className="mt-2 text-sm leading-6 text-[#68758d]">{item.d}</p></div>)}</div></div></section>

    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20"><div className="grid items-center gap-10 lg:grid-cols-2"><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Built for local commerce</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Sell with a store that works for your business.</h2><p className="mt-4 max-w-xl text-sm leading-7 text-[#68758d]">Whether you sell fashion, beauty products, electronics or everyday essentials, give customers one clear place to browse your products and place orders.</p><div className="mt-6 grid grid-cols-2 gap-3">{["Fashion and clothing","Beauty and skincare","Electronics and gadgets","Home and everyday goods"].map(x=><div key={x} className="flex items-center gap-2 rounded-xl border border-[#e8edf6] bg-white p-3 text-xs font-extrabold"><Check size={15} className="shrink-0 text-[#0755e8]"/>{x}</div>)}</div></div><div className="rounded-[1.6rem] bg-[#071746] p-7 text-white sm:p-9"><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-blue-200"><Smartphone size={24}/></div><div><p className="text-xs font-bold uppercase tracking-[.15em] text-blue-200">Made for mobile</p><h3 className="mt-1 text-xl font-black">Your store goes where your customers are.</h3></div></div><p className="mt-5 text-sm leading-7 text-blue-100/80">Customers can open your storefront on their phones, browse your products and place orders. You can manage your store through your merchant dashboard.</p><div className="mt-6 flex items-center gap-2 text-sm font-extrabold"><ShieldCheck size={18} className="text-blue-200"/> Your brand. Your products. Your store.</div></div></div></section>

    <section id="pricing" className="border-y border-[#e9edf5] bg-white py-16 sm:py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="mx-auto max-w-2xl text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Straightforward pricing</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">One plan to get selling.</h2><p className="mt-3 text-sm leading-6 text-[#68758d]">Start with a 14-day free trial. No confusing plan tiers.</p></div><article className="mx-auto mt-9 max-w-2xl overflow-hidden rounded-3xl border border-[#dce5f5] bg-[#ffffff] shadow-xl shadow-blue-950/5"><div className="bg-[#071746] px-7 py-7 text-white sm:px-9"><p className="text-xs font-black uppercase tracking-[.18em] text-blue-200">Vendora Standard</p><div className="mt-3 flex items-end gap-2"><span className="text-5xl font-black">D500</span><span className="pb-1 text-sm text-blue-100">/ month</span></div><p className="mt-2 text-sm text-blue-100">14 days free to get started.</p></div><div className="p-7 sm:p-9"><div className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 text-center"><div><p className="text-2xl font-black">500</p><p className="text-xs text-[#68758d]">Products</p></div><div><p className="text-2xl font-black">1</p><p className="text-xs text-[#68758d]">Online store</p></div></div><ul className="mt-6 grid gap-3 text-sm text-[#53617d] sm:grid-cols-2">{["Branded online storefront","Product sizes and colour variants","Order and inventory management","Customer reviews and ratings","Sales and revenue analytics","Customer receipts","Mobile-friendly dashboard","Customer notifications"].map(item=><li key={item} className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-[#0755e8]"/>{item}</li>)}</ul><div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-sm font-black text-[#071746]">Vendora Commission: 1.75%</p><p className="mt-1 text-xs leading-5 text-[#53617d]">1.75% of the product subtotal on online orders, deducted from the vendor’s proceeds. Delivery charges are excluded. Customers are not charged this commission. ModemPay processing charges are separate.</p></div><Link href="/signup" className="mt-7 flex items-center justify-center rounded-xl bg-[#0755e8] px-6 py-4 font-black text-white transition hover:bg-blue-700">Start your 14-day free trial <ArrowRight className="ml-2" size={17}/></Link><p className="mt-3 text-center text-xs leading-5 text-[#748099]">Monthly renewals are paid by invoice. Automatic recurring debit is not enabled.</p></div></article></div></section>

    <section id="faq" className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20"><div className="text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#0755e8]">Good to know</p><h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Frequently asked questions.</h2></div><div className="mt-8 divide-y divide-[#e8edf6] border-y border-[#e8edf6]">{faqs.map(f=><details key={f.q} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-black"><span>{f.q}</span><ChevronDown size={18} className="shrink-0 text-[#0755e8] transition group-open:rotate-180"/></summary><p className="mt-3 max-w-3xl pr-8 text-sm leading-7 text-[#68758d]">{f.a}</p></details>)}</div></section>

    <section className="mx-5 mb-14 overflow-hidden rounded-[1.7rem] bg-[#071746] sm:mx-8 sm:mb-20"><div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center sm:px-10 sm:py-12"><div><p className="text-xs font-black uppercase tracking-[.2em] text-blue-200">Your next step starts here</p><h2 className="mt-3 max-w-xl text-3xl font-black leading-tight text-white sm:text-4xl">Ready to put your business online?</h2><p className="mt-3 text-sm text-blue-100/80">Create your store and start your 14-day free trial.</p></div><Link href="/signup" className="inline-flex shrink-0 items-center rounded-xl bg-[#0755e8] px-6 py-4 font-black text-[#071746] transition hover:bg-[#0647c5]">Create your store <ArrowRight className="ml-2" size={17}/></Link></div></section>
    <footer className="border-t border-[#e9edf5] bg-white py-7"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 text-xs font-semibold text-[#748099] sm:flex-row sm:px-8"><div className="flex items-center gap-3"><Brand compact/><span>© {new Date().getFullYear()} Vendora.gm</span></div><span>Made for businesses in The Gambia.</span></div></footer>
  </main>;
}
