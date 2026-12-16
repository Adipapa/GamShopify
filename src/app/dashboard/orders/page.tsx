export const dynamic = "force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {formatMoney} from "@/lib/utils";
import {OrderStatusControl} from "@/components/order-status-control";
import {ShoppingBag} from "lucide-react";

export default async function OrdersPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");
 const {data:orders}=await supabase.from("orders").select("id,order_number,customer_name,total,currency,status,payment_status,created_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(100);
 return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
  <Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link>
  <div className="mt-4 sm:mt-6"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">STORE MANAGEMENT</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Orders</h1><p className="mt-2 text-sm text-slate-500">Track customer orders and update their progress.</p></div>
  <div className="mt-6 space-y-3 sm:mt-8 sm:space-y-4">
   {orders?.length?orders.map(o=><article key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="break-all text-sm font-black text-slate-900">{o.order_number}</p><p className="mt-1 truncate text-sm text-slate-600">{o.customer_name}</p></div><p className="shrink-0 text-right text-base font-black">{formatMoney(Number(o.total),o.currency)}</p></div>
    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span className="rounded-full bg-slate-100 px-2.5 py-1 capitalize">Payment: {o.payment_status}</span><span>{new Date(o.created_at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})}</span></div>
    <div className="mt-4 border-t border-slate-100 pt-3"><p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">Order status</p><OrderStatusControl orderId={o.id} initial={o.status}/></div>
   </article>):<div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center"><ShoppingBag size={30} className="mx-auto text-slate-300"/><p className="mt-3 font-bold">No orders yet</p><p className="mt-1 text-sm text-slate-500">Customer orders will appear here.</p></div>}
  </div>
 </main>;
}
