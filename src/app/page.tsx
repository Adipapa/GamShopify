import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Menu, Palette, Package, ShoppingBag, Truck } from "lucide-react";

const heroPhoto = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1500&q=85";

const benefits = [
  { icon: Palette, title: "Make it yours", text: "Choose a design, add your logo and bring your brand colours to life." },
  { icon: Package, title: "Showcase your products", text: "Display your products, photos and prices in one beautiful shop." },
  { icon: ShoppingBag, title: "Manage your orders", text: "Keep track of customer orders from your Vendora dashboard." }
];

function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" aria-label="Vendora home" className="inline-flex items-center">
    <Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className={compact ? "h-12 w-auto object-contain" : "h-14 w-auto object-contain"} />
  </Link>;
}

export default function Home() {
  return <main className="min-h-screen overflow-hidden bg-[#fffdf9] text-[#10234f]">
    <header className="sticky top-0 z-30 border-b border-[#10234f]/[0.07] bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-bold text-[#53617d] md:flex">
          <a href="#how-it-works" className="transition hover:text-[#0755e8]">How it works</a>
          <a href="#why-vendora" className="transition hover:text-[#0755e8]">Why Vendora</a>
          <a href="#pricing" className="transition hover:text-[#0755e8]">Pricing</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/login" className="rounded-xl px-3 py-2.5 text-sm font-extrabold text-[#10234f] hover:bg-blue-50">Log in</Link>
          <Link href="/signup" className="rounded-xl bg-[#0755e8] px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-700">Get started <ArrowRight className="ml-1 inline" size={15}/></Link>
        </div>
      </div>
    </header>

    <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[.92fr_1.08fr] lg:gap-14 lg:py-20">
      <div className="relative z-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-[.12em] text-[#a75a00]"><span className="h-2 w-2 rounded-full bg-[#f49a16]"/> Made for businesses in The Gambia</div>
        <h1 className="max-w-2xl text-[2.8rem] font-black leading-[1.02] tracking-[-.055em] text-[#10234f] sm:text-6xl lg:text-[4.45rem]">Your business deserves <span className="text-[#0755e8]">its own online store.</span></h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-[#58657e] sm:text-lg sm:leading-8">Bring your products and your brand online. Create a beautiful storefront and manage customer orders — without coding.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/signup" className="inline-flex items-center justify-center rounded-xl bg-[#f49a16] px-7 py-4 text-center font-black text-[#10234f] shadow-lg shadow-orange-900/10 transition hover:-translate-y-0.5 hover:bg-[#ffad35]">Create your store <ArrowRight className="ml-2" size={17}/></Link>
          <Link href="/login" className="rounded-xl border border-[#dce3f0] bg-white px-7 py-4 text-center font-extrabold text-[#10234f] transition hover:border-blue-200 hover:bg-blue-50">Merchant login</Link>
        </div>
        <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#68758d]">
          <span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8}"/> 14-day free trial</span>
          <span className="flex items-center gap-2"><Check size={16} className="text-[#0755e8}"/> No coding needed</span>
        </div>
      </div>
      <div className="relative">
        <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-[#ffd58c] via-[#e8efff] to-[#b9d0ff] blur-2xl opacity-70"/>
        <div className="relative overflow-hidden rounded-[1.7rem] border-[7px] border-white bg-white shadow-[0_28px_80px_-32px_rgba(16,35,79,.4)]">
          <div className="relative h-[330px] sm:h-[470px]">
            <div role="img" aria-label="A modern fashion boutique with clothing displayed for customers" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroPhoto})` }}/>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c1d43]/80 via-[#0c1d43]/5 to-transparent"/>
            <div className="absolute left-5 top-5 rounded-xl bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[.18em] text-[#0755e8]">Your brand, online</p>
              <p className="mt-0.5 text-sm font-black text-[#10234f]">Your own storefront</p>
            </div>
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-7">
              <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-300">Meet your next shopfront</p><h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">A better way<br/>to sell online.</h2></div>
              <div className="hidden rounded-xl bg-[#f49a16] px-4 py-3 text-sm font-black text-[#10234f] sm:block">VENDORA.GM</div>
            </div>
          </div>
        </div>
        <div className="absolute -bottom-5 right-4 rounded-xl border border-blue-100 bg-white px-4 py-3 shadow-xl sm:-right-4"><p className="text-xs font-bold text-[#64718a]">Simple to set up</p><p className="text-sm font-black text-[#10234f]">Built for your business</p></div>
      </div>
    </section>

    <section id="why-vendora" className="border-y border-[#e9edf5] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#e58a0c]">Everything in one place</p><h2 className="mt-3 text-3xl font-black tracking-tight text-[#10234f] sm:text-4xl">Your store. Your way.</h2><p className="mt-3 text-sm leading-6 text-[#68758d] sm:text-base">The essentials to take your business online and stay organised.</p></div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">{benefits.map(({icon:Icon,title,text},i)=><article key={title} className="rounded-2xl border border-[#e8edf6] bg-[#fffdf9] p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"><div className={`grid h-11 w-11 place-items-center rounded-xl ${i===1?"bg-orange-100 text-[#b96a00]":"bg-blue-50 text-[#0755e8]"}`}><Icon size={21}/></div><h3 className="mt-5 text-lg font-black text-[#10234f]">{title}</h3><p className="mt-2 text-sm leading-6 text-[#68758d]">{text}</p></article>)}</div>
      </div>
    </section>

    <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-[#e58a0c]">Getting started</p><h2 className="mt-3 text-3xl font-black tracking-tight text-[#10234f] sm:text-4xl">Three simple steps.</h2></div><p className="max-w-md text-sm leading-6 text-[#68758d]">Set up your storefront, add your products and share your store with customers.</p></div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">{[{n:"01",t:"Create your store",d:"Register, choose your store name and select a design."},{n:"02",t:"Add your products",d:"Upload photos, descriptions and prices."},{n:"03",t:"Publish and share",d:"Preview your shop, publish it and share your link."}].map(item=><div key={item.n} className="flex gap-4 rounded-2xl border border-[#e8edf6] bg-white p-5"><span className="text-lg font-black text-[#f49a16]">{item.n}</span><div><h3 className="font-black text-[#10234f]">{item.t}</h3><p className="mt-1 text-sm leading-6 text-[#68758d]">{item.d}</p></div></div>)}</div>
    </section>

    <section id="pricing" className="border-y border-[#e9edf5] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-black uppercase tracking-[.2em] text-[#e58a0c]">Straightforward pricing</p><h2 className="mt-3 text-3xl font-black tracking-tight text-[#10234f] sm:text-4xl">One plan. Everything you need.</h2><p className="mt-3 text-sm leading-6 text-[#68758d]">No confusing tiers. Start with a 14-day free trial.</p></div>
        <article className="mx-auto mt-8 max-w-2xl overflow-hidden rounded-3xl border border-[#dce5f5] bg-[#fffdf9] shadow-xl shadow-blue-950/5">
          <div className="bg-[#10234f] px-7 py-7 text-white sm:px-9"><p className="text-xs font-black uppercase tracking-[.18em] text-orange-300">Vendora Standard</p><div className="mt-3 flex items-end gap-2"><span className="text-5xl font-black">D500</span><span className="pb-1 text-sm text-blue-100">/ month</span></div><p className="mt-2 text-sm text-blue-100">14 days free. Cancel when you need to.</p></div>
          <div className="p-7 sm:p-9"><div className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 text-center"><div><p className="text-2xl font-black text-[#10234f]">500</p><p className="text-xs text-[#68758d]">Products</p></div><div><p className="text-2xl font-black text-[#10234f]">1</p><p className="text-xs text-[#68758d]">Online store</p></div></div>
            <ul className="mt-6 grid gap-3 text-sm text-[#53617d] sm:grid-cols-2">{["Branded online storefront","Product sizes and colour variants","Order and inventory management","Customer reviews and ratings","Sales and revenue analytics","Customer receipts","Mobile-friendly dashboard","Customer notifications"].map(item=><li key={item} className="flex items-start gap-2"><Check size={17} className="mt-0.5 shrink-0 text-[#0755e8]"/>{item}</li>)}</ul>
            <Link href="/signup" className="mt-7 flex items-center justify-center rounded-xl bg-[#0755e8] px-6 py-4 font-black text-white transition hover:bg-blue-700">Start your 14-day free trial <ArrowRight className="ml-2" size={17}/></Link>
            <p className="mt-3 text-center text-xs leading-5 text-[#748099]">Billed monthly in Gambian dalasi. Monthly renewals are paid by invoice; automatic recurring debit is not enabled.</p>
          </div>
        </article>
      </div>
    </section>

    <section className="mx-5 mb-14 overflow-hidden rounded-[1.7rem] bg-[#10234f] sm:mx-8 sm:mb-20">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-9 sm:flex-row sm:items-center sm:px-10 sm:py-12"><div><p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">Your next step starts here</p><h2 className="mt-3 max-w-xl text-3xl font-black leading-tight text-white sm:text-4xl">Ready to put your business online?</h2><p className="mt-3 text-sm text-blue-100/80">Start with a 14-day free trial.</p></div><Link href="/signup" className="inline-flex shrink-0 items-center rounded-xl bg-[#f49a16] px-6 py-4 font-black text-[#10234f] transition hover:bg-[#ffb13e]">Get started <ArrowRight className="ml-2" size={17}/></Link></div>
    </section>
    <footer className="border-t border-[#e9edf5] bg-white py-7"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 text-xs font-semibold text-[#748099] sm:flex-row sm:px-8"><div className="flex items-center gap-3"><Brand compact/><span>© {new Date().getFullYear()} Vendora.gm</span></div><span>Made for businesses in The Gambia.</span></div></footer>
  </main>;
}
