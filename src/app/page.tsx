"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronRight, Globe2, LayoutDashboard, Menu, Package, Sparkles, Store, WandSparkles, X } from "lucide-react";

const examples = ["A fashion boutique in Banjul selling dresses, shoes and handbags", "A cosmetics shop with skincare, makeup and beauty accessories", "An electronics store selling phones and accessories"];

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  async function generate() {
    setError(""); setDraft(null); setLoading(true);
    try {
      const response = await fetch("/api/ai/generate-store", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not generate your store.");
      setDraft(data.draft);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setLoading(false); }
  }

  return <main className="min-h-screen overflow-hidden">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
      <a href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-xl"><span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-white"><Store size={19}/></span>gam<span className="text-blue-600">shopify</span></a>
      <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex"><a href="#how">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a></nav>
      <div className="hidden items-center gap-3 md:flex"><a className="px-4 py-2 text-sm font-semibold text-slate-700" href="/login">Log in</a><a className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700" href="/signup">Start your store <ArrowRight className="ml-1 inline" size={15}/></a></div>
      <button className="md:hidden" aria-label="Toggle menu" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X/> : <Menu/>}</button>
    </header>
    {mobileMenu && <div className="border-t bg-white px-5 py-4 md:hidden"><a className="block py-2" href="#how">How it works</a><a className="block py-2" href="#features">Features</a><a className="block py-2" href="#pricing">Pricing</a><a className="block py-2 font-semibold text-blue-600" href="/signup">Start your store</a></div>}

    <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 lg:grid-cols-[1.03fr_.97fr] lg:px-8 lg:pb-32 lg:pt-24">
      <div className="absolute -left-48 top-10 -z-10 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl"/>
      <div><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700"><Sparkles size={14}/> AI-powered commerce for African businesses</div>
        <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight text-ink sm:text-6xl">Your business deserves a <span className="text-blue-600">beautiful</span> online store.</h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">Describe what you sell. GamShopify helps you create your store, organise products and start receiving orders — without needing to code.</p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm text-slate-600"><span className="flex items-center gap-1.5"><Check size={16} className="text-emerald-600"/> 14-day free trial</span><span className="flex items-center gap-1.5"><Check size={16} className="text-emerald-600"/> No coding required</span><span className="flex items-center gap-1.5"><Check size={16} className="text-emerald-600"/> Built for local payments</span></div>
        <a href="/signup" className="mt-9 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">Create your store <ArrowRight size={17}/></a>
        <p className="mt-3 text-xs text-slate-500">Start free. Choose a monthly plan after your trial.</p>
      </div>
      <div className="relative">
        <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-blue-100 via-indigo-50 to-white blur-xl"/>
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
          <div className="flex items-center justify-between border-b px-5 py-4"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-400"/><span className="h-2.5 w-2.5 rounded-full bg-amber-400"/><span className="h-2.5 w-2.5 rounded-full bg-emerald-400"/></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">Your store preview</span></div>
          <div className="bg-gradient-to-br from-slate-950 via-slate-800 to-blue-950 px-7 py-12 text-white"><p className="text-xs font-semibold uppercase tracking-[.25em] text-blue-200">New collection</p><h2 className="mt-3 text-4xl font-bold">Find your<br/>everyday style.</h2><p className="mt-3 max-w-xs text-sm text-slate-300">Thoughtfully selected pieces for every moment.</p><span className="mt-6 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900">Shop collection</span></div>
          <div className="grid grid-cols-2 gap-3 p-5"><div className="rounded-2xl bg-rose-50 p-5"><div className="h-24 rounded-xl bg-gradient-to-br from-rose-200 to-orange-100"/><p className="mt-3 text-sm font-semibold">New arrivals</p><p className="text-xs text-slate-500">Your latest products</p></div><div className="rounded-2xl bg-blue-50 p-5"><div className="h-24 rounded-xl bg-gradient-to-br from-blue-200 to-indigo-100"/><p className="mt-3 text-sm font-semibold">Best sellers</p><p className="text-xs text-slate-500">Customer favourites</p></div></div>
        </div>
        <div className="absolute -bottom-5 -left-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-soft"><div className="flex items-center gap-3"><span className="rounded-xl bg-emerald-50 p-2 text-emerald-600"><Package size={19}/></span><div><p className="text-sm font-bold">New order received</p><p className="text-xs text-slate-500">Your next customer is waiting</p></div></div></div>
      </div>
    </section>

    <section id="how" className="border-y border-slate-100 bg-white py-20"><div className="mx-auto max-w-7xl px-5 lg:px-8"><div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Simple by design</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">From idea to online store in minutes</h2><p className="mt-4 text-slate-600">No technical setup. You stay in control at every step.</p></div><div className="mt-12 grid gap-6 md:grid-cols-3">{[{n:"01",icon:<WandSparkles/>,title:"Describe your business",body:"Tell the AI what you sell and the kind of store you want."},{n:"02",icon:<LayoutDashboard/>,title:"Review your store",body:"Get a store draft, then edit the design and products before publishing."},{n:"03",icon:<Globe2/>,title:"Share and sell",body:"Publish on your GamShopify subdomain and manage incoming orders."}].map(x=><div key={x.n} className="rounded-2xl border border-slate-200 p-7"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600">{x.icon}</span><span className="text-sm font-bold text-slate-300">{x.n}</span></div><h3 className="mt-6 text-lg font-bold">{x.title}</h3><p className="mt-2 leading-7 text-slate-600">{x.body}</p></div>)}</div></div></section>

    <section id="features" className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><div className="grid gap-12 lg:grid-cols-2 lg:items-center"><div><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Everything in one place</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Run your online business without the complexity.</h2><p className="mt-5 leading-7 text-slate-600">Your storefront, catalogue, orders and customer activity work together in one simple merchant workspace.</p><ul className="mt-8 space-y-4">{["AI-assisted store creation and product copy","Product catalogue, variants and stock management","Order tracking and customer information","Wave payment connection, subject to merchant approval","Delivery zones, pickup and local fulfilment options"].map(v=><li key={v} className="flex gap-3 text-sm text-slate-700"><Check className="mt-0.5 shrink-0 text-emerald-600" size={18}/>{v}</li>)}</ul></div><div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-8"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-slate-500">Merchant workspace</p><h3 className="mt-1 text-xl font-bold">Your business at a glance</h3></div><span className="rounded-lg bg-blue-50 p-3 text-blue-600"><LayoutDashboard/></span></div><div className="mt-7 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Orders</p><p className="mt-2 text-2xl font-bold">—</p><p className="text-xs text-slate-400">Your orders appear here</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Products</p><p className="mt-2 text-2xl font-bold">—</p><p className="text-xs text-slate-400">Your catalogue</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Store visits</p><p className="mt-2 text-2xl font-bold">—</p><p className="text-xs text-slate-400">Traffic overview</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Store status</p><p className="mt-2 text-sm font-bold text-amber-600">Not published</p><p className="text-xs text-slate-400">Publish when ready</p></div></div><div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-sm font-semibold text-blue-900">Your store, your decisions</p><p className="mt-1 text-xs leading-5 text-blue-800">AI prepares drafts. You approve products, prices and changes before customers see them.</p></div></div></div></section>

    <section id="pricing" className="bg-slate-950 py-20 text-white"><div className="mx-auto max-w-4xl px-5 text-center"><p className="text-sm font-bold uppercase tracking-widest text-blue-300">Try before you subscribe</p><h2 className="mt-3 text-3xl font-bold sm:text-4xl">14 days to build your store.</h2><p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">Every new merchant starts with a 14-day trial. Monthly plans and feature limits will be shown clearly before the trial ends. No surprise charges.</p><a href="/signup" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-slate-950 hover:bg-blue-50">Start your 14-day trial <ChevronRight size={17}/></a></div></section>

    <footer className="border-t border-slate-200 bg-white py-8"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 text-sm text-slate-500 sm:flex-row lg:px-8"><p>© {new Date().getFullYear()} GamShopify. Commerce made simpler.</p><p>Built for The Gambia. Designed to grow across Africa.</p></div></footer>
  </main>;
}