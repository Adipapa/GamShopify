export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Package, ShoppingBag, Sparkles, Store, Truck, Wallet, ArrowUpRight, CircleCheck } from "lucide-react";

export default async function DashboardPage() {
  let supabase;
  try { supabase = await createClient(); } catch { redirect("/login?error=setup"); }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { count: productCount }, { count: orderCount }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,status,currency").eq("owner_id", user.id).maybeSingle(),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("owner_id", user.id),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("owner_id", user.id)
  ]);
  const actions = [{href:"/dashboard/products",icon:Package,title:"Add products",desc:"Build your catalogue"},{href:"/dashboard/ai",icon:Sparkles,title:"Build with AI",desc:"Create your store from a prompt"},{href:"/dashboard/orders",icon:ShoppingBag,title:"Manage orders",desc:"View and update customer orders"},{href:"/dashboard/settings/payments",icon:Wallet,title:"Set up payments",desc:"Connect Wave when approved"},{href:"/dashboard/settings/delivery",icon:Truck,title:"Delivery settings",desc:"Choose areas and charges"},{href:"/dashboard/billing",icon:Wallet,title:"Plans and billing",desc:"14-day trial and monthly plans"}];
  return <main className="min-h-screen"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4"><Link href="/" className="text-xl font-black">gam<span className="text-emerald-700">shopify</span></Link><div className="flex items-center gap-4 text-sm"><span className="hidden text-slate-500 sm:block">{user.email}</span><form action="/auth/logout" method="post"><button className="font-semibold text-slate-600">Log out</button></form></div></div></header>
  <div className="mx-auto max-w-7xl px-6 py-10"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-emerald-700">MERCHANT WORKSPACE</p><h1 className="mt-2 text-3xl font-black">Good to see you.</h1><p className="mt-2 text-slate-500">Here’s what’s happening with your shop.</p></div><Link href="/dashboard/ai" className="rounded-xl bg-emerald-700 px-5 py-3 text-center text-sm font-bold text-white"><Sparkles className="mr-2 inline" size={16}/> Build my store</Link></div>
  {!store && <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900">Your store setup is incomplete. <Link href="/dashboard/setup" className="font-bold underline">Continue setup</Link></div>}
  <div className="mt-8 grid gap-4 sm:grid-cols-3">{[{label:"Products",value:productCount ?? 0},{label:"Orders",value:orderCount ?? 0},{label:"Store status",value:store?.status ?? "Not created"}].map(x=><div key={x.label} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-sm text-slate-500">{x.label}</div><div className="mt-2 text-2xl font-black">{x.value}</div></div>)}</div>
  <section className="mt-10"><h2 className="text-lg font-extrabold">Your next steps</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{actions.map(({href,icon:Icon,title,desc})=><Link key={href} href={href} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 hover:border-emerald-300 hover:shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><Icon size={20}/></span><span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="mt-1 block text-sm text-slate-500">{desc}</span></span><ArrowUpRight size={17} className="text-slate-400"/></Link>)}</div></section>
  <section className="mt-10 rounded-2xl bg-slate-950 p-6 text-white"><div className="flex items-center gap-3"><CircleCheck className="text-emerald-400"/><div className="font-bold">14-day free trial</div></div><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Your trial begins when your account is created. Choose a monthly plan before the trial ends to keep your store tools active. Billing checkout will be enabled after the subscription payment provider is configured.</p></section>
  </div></main>;
}