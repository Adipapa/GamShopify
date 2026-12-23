export const dynamic = "force-dynamic";
import Link from "next/link";
import Image from "next/image";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {platformAdminEmails} from "@/lib/env";
import {formatMoney} from "@/lib/utils";
import {MerchantNotifications} from "@/components/merchant-notifications";
import {ArrowUpRight,ExternalLink,Package,ShoppingBag,Settings,Truck,Wallet,Store,Clock3,Palette,Plus,ChevronRight,Star,ShieldCheck} from "lucide-react";

const rootDomain=process.env.NEXT_PUBLIC_ROOT_DOMAIN||"dreamy-scone-c871c6.netlify.app";

export default async function DashboardPage(){
 let supabase;
 try{supabase=await createClient();}catch{redirect("/login?error=setup");}
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");

 const [{data:store},{count:productCount},{count:orderCount},{data:recentOrders},{count:pendingOrders},{data:salesOrders}]=await Promise.all([
  supabase.from("stores").select("id,name,slug,status,currency,setup_completed_at").eq("owner_id",user.id).maybeSingle(),
  supabase.from("products").select("*",{count:"exact",head:true}).eq("owner_id",user.id),
  supabase.from("orders").select("*",{count:"exact",head:true}).eq("owner_id",user.id),
  supabase.from("orders").select("id,order_number,customer_name,total,currency,status,created_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(6),
  supabase.from("orders").select("*",{count:"exact",head:true}).eq("owner_id",user.id).in("status",["pending","confirmed","processing","ready","out_for_delivery"]),
  supabase.from("orders").select("total,currency,status,payment_status").eq("owner_id",user.id)
 ]);
 if(!store||!store.setup_completed_at)redirect("/dashboard/setup");

 const storefrontUrl=`https://${rootDomain}/shop/${store.slug}`;
 const salesValue=(salesOrders??[]).filter(order=>order.status!=="cancelled"&&order.payment_status==="paid").reduce((sum,order)=>sum+Number(order.total||0),0);
 const salesCurrency=store.currency||salesOrders?.[0]?.currency||"GMD";
 const nav=[{href:"/dashboard",label:"Overview",active:true},{href:"/dashboard/orders",label:"Orders"},{href:"/dashboard/complaints",label:"Complaints"},{href:"/dashboard/products",label:"Products"},{href:"/dashboard/inventory",label:"Inventory"},{href:"/dashboard/appearance",label:"Store design"},{href:"/dashboard/reviews",label:"Reviews"},{href:"/dashboard/verification",label:"Verification"}];
 const stats=[
  {label:"Sales value",value:formatMoney(salesValue,salesCurrency),note:"Payments successfully recorded",href:"/dashboard/orders",action:"View sales",icon:Wallet,tone:"emerald"},
  {label:"Total orders",value:String(orderCount??0),note:"All customer orders",href:"/dashboard/orders",action:"Manage orders",icon:ShoppingBag,tone:"blue"},
  {label:"Products",value:String(productCount??0),note:"In your catalogue",href:"/dashboard/products",action:"Manage products",icon:Package,tone:"violet"},
  {label:"Needs attention",value:String(pendingOrders??0),note:"Orders to process",href:"/dashboard/orders",action:"Review orders",icon:Clock3,tone:"amber"}
 ];
 return <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
  <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
   <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
    <Link href="/" aria-label="Vendora home" className="inline-flex shrink-0 items-center"><Image src="/images/vendorlogo.png" alt="Vendora" width={150} height={84} priority className="h-10 w-auto object-contain sm:h-11"/></Link>
    <div className="flex items-center gap-2 sm:gap-4">
     <span className="hidden max-w-[200px] truncate text-xs text-slate-500 sm:block">{user.email}</span>
     {platformAdminEmails.includes((user.email||"").toLowerCase())&&<Link href="/admin" className="hidden text-xs font-bold text-blue-700 sm:block">Admin</Link>}
     <form action="/auth/logout" method="post"><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50">Log out</button></form>
    </div>
   </div>
   <nav aria-label="Dashboard navigation" className="mx-auto hidden max-w-7xl gap-1 px-6 pb-3 lg:px-8 md:flex">
    {nav.map(item=><Link key={item.href} href={item.href} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${item.active?"bg-blue-50 text-blue-700":"text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>{item.label}</Link>)}
   </nav>
  </header>

  <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
   <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
     <p className="text-[11px] font-bold uppercase tracking-[.18em] text-blue-700">MERCHANT WORKSPACE</p>
     <h1 className="mt-1.5 text-2xl font-black tracking-tight sm:text-3xl">Good to see you.</h1>
     <p className="mt-1 text-sm text-slate-500">Here’s what’s happening with your store.</p>
    </div>
    <Link href="/dashboard/preview" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 sm:w-auto"><Store size={16}/> Edit storefront <ArrowUpRight size={15}/></Link>
   </div>

   <section className="mt-5 overflow-hidden rounded-2xl bg-[#101d38] text-white shadow-sm">
    <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:px-7">
     <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
       <span className={`h-2 w-2 rounded-full ${store.status==="published"?"bg-emerald-400":"bg-amber-400"}`}/>
       <span className="text-[11px] font-bold uppercase tracking-[.14em] text-blue-200">{store.status==="published"?"Store is live":"Store not yet published"}</span>
      </div>
      <h2 className="mt-2 break-words text-xl font-black sm:text-2xl">{store.name}</h2>
      <p className="mt-1 break-all text-xs text-blue-100/70 sm:text-sm">{storefrontUrl}</p>
      <div className="mt-4 flex flex-col gap-2 xs:flex-row sm:flex-row">
       <a href={storefrontUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-slate-900 hover:bg-blue-50">View webshop <ExternalLink size={13}/></a>
       <Link href="/dashboard/publish" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10">{store.status==="published"?"Publishing settings":"Publish webshop"} <ArrowUpRight size={13}/></Link>
      </div>
     </div>
     <div className="grid grid-cols-2 gap-2 sm:min-w-[260px] sm:gap-3">
      <div className="rounded-xl border border-white/10 bg-white/[.07] p-3.5 sm:p-4"><p className="text-[11px] text-blue-100/70">Products</p><p className="mt-1 text-2xl font-black tabular-nums">{productCount??0}</p></div>
      <div className="rounded-xl border border-white/10 bg-white/[.07] p-3.5 sm:p-4"><p className="text-[11px] text-blue-100/70">Orders</p><p className="mt-1 text-2xl font-black tabular-nums">{orderCount??0}</p></div>
     </div>
    </div>
   </section>

   <section aria-label="Store performance" className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
    {stats.map(({label,value,note,href,action,icon:Icon,tone})=><Link key={label} href={href} className="group min-w-0 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,.03)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm sm:p-5">
     <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500 sm:text-sm">{label}</span><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone==="emerald"?"bg-emerald-50 text-emerald-700":tone==="violet"?"bg-violet-50 text-violet-700":tone==="amber"?"bg-amber-50 text-amber-700":"bg-blue-50 text-blue-700"}`}><Icon size={16}/></span></div>
     <p className="mt-3 break-words text-xl font-black tracking-tight tabular-nums sm:text-2xl">{value}</p>
     <p className="mt-1 min-h-8 text-[10px] leading-4 text-slate-400 sm:text-xs">{note}</p>
     <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 group-hover:gap-2">{action} <ArrowUpRight size={12}/></span>
    </Link>)}
   </section>

   <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,.8fr)] lg:gap-5">
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.03)] sm:p-6">
     <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-base font-black sm:text-lg">Recent orders</h2><p className="mt-1 text-xs text-slate-500">The latest activity from your customers.</p></div>
      <Link href="/dashboard/orders" className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50">All orders <ChevronRight size={14}/></Link>
     </div>
     {recentOrders?.length?<div className="mt-4 divide-y divide-slate-100">
      {recentOrders.map(order=><div key={order.id} className="flex min-w-0 flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
       <div className="min-w-0"><p className="truncate text-sm font-bold">{order.order_number}</p><p className="mt-1 truncate text-xs text-slate-500">{order.customer_name} <span className="px-1 text-slate-300">·</span>{new Date(order.created_at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</p></div>
       <div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-sm font-bold tabular-nums">{formatMoney(Number(order.total),order.currency)}</span><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${order.status==="completed"?"bg-emerald-50 text-emerald-700":order.status==="cancelled"?"bg-rose-50 text-rose-700":order.status==="out_for_delivery"?"bg-violet-50 text-violet-700":"bg-amber-50 text-amber-700"}`}>{order.status.replaceAll("_"," ")}</span></div>
      </div>)}
     </div>:<div className="mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-9 text-center"><ShoppingBag size={24} className="mx-auto text-slate-300"/><p className="mt-3 text-sm font-bold">No orders yet</p><p className="mt-1 text-xs text-slate-500">New customer orders will appear here.</p></div>}
    </section>

    <aside className="min-w-0 space-y-4">\n     <MerchantNotifications/>
     <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.03)] sm:p-5">
      <h2 className="text-sm font-black">Quick actions</h2><p className="mt-1 text-xs text-slate-500">Shortcuts to run your store.</p>
      <div className="mt-3 space-y-1">
       <Link href="/dashboard/products" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Plus size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Add a product</span><span className="mt-0.5 block text-[10px] text-slate-400">Grow your catalogue</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
       <Link href="/dashboard/inventory" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Package size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Manage inventory</span><span className="mt-0.5 block text-[10px] text-slate-400">Update stock and low-stock items</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
       <Link href="/dashboard/appearance" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-700"><Palette size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Customize your store</span><span className="mt-0.5 block text-[10px] text-slate-400">Design and branding</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
       <Link href="/dashboard/orders" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><ShoppingBag size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Manage orders</span><span className="mt-0.5 block text-[10px] text-slate-400">Review and fulfil sales</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
       <Link href="/dashboard/complaints" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-700"><ShieldCheck size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Complaints & disputes</span><span className="mt-0.5 block text-[10px] text-slate-400">Respond to customer concerns</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
       <Link href="/dashboard/reviews" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Star size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Customer reviews</span><span className="mt-0.5 block text-[10px] text-slate-400">Approve ratings and feedback</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
       <Link href="/dashboard/verification" className="flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><ShieldCheck size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold">Business verification</span><span className="mt-0.5 block text-[10px] text-slate-400">Apply for your Verified Business badge</span></span><ChevronRight size={15} className="text-slate-400"/></Link>
      </div>
     </section>
     <section className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2"><Settings size={16} className="text-slate-500"/><h2 className="text-sm font-black">Store settings</h2></div>
      <p className="mt-1 text-xs text-slate-500">Manage how your business operates.</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
       <Link href="/dashboard/settings/payments" className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><span><Wallet className="mr-2 inline" size={14}/>Payments</span><ChevronRight size={14}/></Link>
       <Link href="/dashboard/settings/orders" className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><span><Settings className="mr-2 inline" size={14}/>Order settings</span><ChevronRight size={14}/></Link>
       <Link href="/dashboard/settings/delivery" className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><span><Truck className="mr-2 inline" size={14}/>Delivery</span><ChevronRight size={14}/></Link>
       <Link href="/dashboard/billing" className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><span><Settings className="mr-2 inline" size={14}/>Billing</span><ChevronRight size={14}/></Link>
      </div>
     </section>
    </aside>
   </div>
   <p className="mt-7 pb-2 text-center text-[10px] text-slate-400">Vendora merchant workspace · Built for businesses in The Gambia</p>
  </div>
 </main>;
}
