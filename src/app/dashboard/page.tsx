export const dynamic = "force-dynamic";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { platformAdminEmails } from "@/lib/env";
import { Package, ShoppingBag, Sparkles, Store, Truck, Wallet, ArrowUpRight, CircleCheck, ExternalLink, Palette } from "lucide-react";

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "earnest-sherbet-5479e1.netlify.app";

export default async function DashboardPage() {
  let supabase;
  try { supabase = await createClient(); } catch { redirect("/login?error=setup"); }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: store }, { count: productCount }, { count: orderCount }] = await Promise.all([
    supabase.from("stores").select("id,name,slug,status,currency,content,setup_completed_at").eq("owner_id", user.id).maybeSingle(),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("owner_id", user.id),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("owner_id", user.id)
  ]);
  if (!store || !store.setup_completed_at) redirect("/dashboard/setup");

  const actions = [
    {href:"/dashboard/appearance",icon:Palette,title:"1. Store appearance",desc:"Choose your template and upload your logo"},
    {href:"/dashboard/products",icon:Package,title:"2. Manage products",desc:"Add, edit and organise your catalogue"},
    {href:"/dashboard/preview",icon:Store,title:"3. Preview & edit webshop",desc:"Review your storefront before publishing"},
    {href:"/dashboard/publish",icon:ExternalLink,title:"4. Publish webshop",desc:"Make your store available to customers"},
    {href:"/dashboard/orders",icon:ShoppingBag,title:"Manage orders",desc:"View and update customer orders"},
    {href:"/dashboard/settings/payments",icon:Wallet,title:"Set up payments",desc:"Connect Wave when approved"},
    {href:"/dashboard/settings/delivery",icon:Truck,title:"Delivery settings",desc:"Choose areas and charges"},
    {href:"/dashboard/billing",icon:Wallet,title:"Plans and billing",desc:"14-day trial and monthly plans"}
  ];
  const storefrontUrl = store ? `https://${rootDomain}/shop/${store.slug}` : null;
  return <main className="min-h-screen"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4"><Link href="/" aria-label="Vendora home" className="inline-flex items-center"><Image src="/images/vendorlogo.png" alt="Vendora" width={190} height={107} priority className="h-16 w-auto object-contain" /></Link><div className="flex items-center gap-4 text-sm">{user.email && platformAdminEmails.includes(user.email.toLowerCase()) && <Link href="/admin" className="font-bold text-blue-700">Super Admin</Link>}<span className="hidden text-slate-500 sm:block">{user.email}</span><form action="/auth/logout" method="post"><button className="font-semibold text-slate-600">Log out</button></form></div></div></header>
  <div className="mx-auto max-w-7xl px-6 py-10"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-blue-700">MERCHANT WORKSPACE</p><h1 className="mt-2 text-3xl font-black">Good to see you.</h1><p className="mt-2 text-slate-500">Here’s what’s happening with your shop.</p></div><Link href="/dashboard/preview" className="rounded-xl bg-blue-700 px-5 py-3 text-center text-sm font-bold text-white"><Sparkles className="mr-2 inline" size={16}/> Preview my store</Link></div>
  <section className="mt-8 flex flex-col justify-between gap-3 rounded-2xl border border-blue-200 bg-white p-5 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold text-slate-500">YOUR STOREFRONT</p><p className="mt-1 break-all font-bold">{storefrontUrl}</p><p className="mt-1 text-xs capitalize text-slate-500">Status: {store.status}</p></div><Link href="/dashboard/preview" className="rounded-xl border border-blue-700 px-4 py-2.5 text-center text-sm font-bold text-blue-700">Preview & edit</Link>{store.status === "published" ? <a href={storefrontUrl!} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-700 px-4 py-2.5 text-center text-sm font-bold text-white">View store <ExternalLink className="ml-1 inline" size={14}/></a> : <Link href="/dashboard/publish" className="rounded-xl bg-blue-700 px-4 py-2.5 text-center text-sm font-bold text-white">Publish store</Link>}</section>
  <div className="mt-8 grid gap-4 sm:grid-cols-3">{[{label:"Products",value:productCount ?? 0},{label:"Orders",value:orderCount ?? 0},{label:"Store status",value:store.status}].map(x=><div key={x.label} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-sm text-slate-500">{x.label}</div><div className="mt-2 text-2xl font-black">{x.value}</div></div>)}</div>
  <section className="mt-10"><h2 className="text-lg font-extrabold">Manage your store</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{actions.map(({href,icon:Icon,title,desc})=><Link key={href} href={href} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 hover:shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-800"><Icon size={20}/></span><span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="mt-1 block text-sm text-slate-500">{desc}</span></span><ArrowUpRight size={17} className="text-slate-400"/></Link>)}</div></section>
  <section className="mt-10 rounded-2xl bg-slate-950 p-6 text-white"><div className="flex items-center gap-3"><CircleCheck className="text-blue-400"/><div className="font-bold">14-day free trial</div></div><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Your trial begins when your account is created. Choose a monthly plan before the trial ends to keep your store tools active. Billing checkout will be enabled after the subscription payment provider is configured.</p></section>
  </div></main>;
}
