"use client";
import {useMemo,useState} from "react";
import {OrderStatusControl} from "@/components/order-status-control";
import {formatMoney} from "@/lib/utils";
import {Search,ShoppingBag,Phone,MapPin,Package,Copy,Check} from "lucide-react";

type Item={order_id:string;product_name:string;quantity:number;unit_price:number;line_total:number};
type Order={id:string;order_number:string;customer_name:string;customer_phone:string;delivery_address:string|null;fulfillment_method:string;total:number;currency:string;status:string;payment_status:string;created_at:string;items:Item[]};
const statusLabel:Record<string,string>={pending:"New order",confirmed:"Confirmed",processing:"Processing",ready:"Ready",out_for_delivery:"Out for delivery",completed:"Completed",cancelled:"Cancelled"};
export function OrdersManagement({orders}:{orders:Order[]}){
 const [query,setQuery]=useState("");const [filter,setFilter]=useState("all");const [copied,setCopied]=useState("");
 const counts=useMemo(()=>({all:orders.length,new:orders.filter(o=>o.status==="pending").length,active:orders.filter(o=>["confirmed","processing","ready","out_for_delivery"].includes(o.status)).length,completed:orders.filter(o=>o.status==="completed").length}),[orders]);
 const visible=useMemo(()=>orders.filter(o=>{
  const q=query.trim().toLowerCase();const matches=!q||[o.order_number,o.customer_name,o.customer_phone,o.delivery_address||""].join(" ").toLowerCase().includes(q);
  const status=filter==="all"|| (filter==="new"?o.status==="pending":filter==="active"?["confirmed","processing","ready","out_for_delivery"].includes(o.status):o.status===filter);
  return matches&&status;
 }),[orders,query,filter]);
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setCopied(value);window.setTimeout(()=>setCopied(""),1600);}catch{}}
 return <div>
  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
   {([{key:"all",label:"All orders",value:counts.all},{key:"new",label:"New orders",value:counts.new},{key:"active",label:"In progress",value:counts.active},{key:"completed",label:"Completed",value:counts.completed}] as const).map(x=><button key={x.key} onClick={()=>setFilter(x.key)} className={`rounded-2xl border p-4 text-left transition ${filter===x.key?"border-blue-600 bg-blue-50":"border-slate-200 bg-white hover:border-slate-300"}`}><p className="text-xs font-semibold text-slate-500">{x.label}</p><p className="mt-1 text-2xl font-black text-slate-900">{x.value}</p></button>)}
  </div>
  <div className="mt-5 flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search order, customer, phone or address" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/></label><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold"><option value="all">All orders</option><option value="new">New orders</option><option value="active">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
  <div className="mt-5 flex items-center justify-between"><p className="text-sm font-bold text-slate-700">{visible.length} {visible.length===1?"order":"orders"}</p><p className="text-xs text-slate-400">Newest first · Payment remains unpaid until received</p></div>
  <div className="mt-3 space-y-4">
   {visible.length?visible.map(o=><article key={o.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5"><div className="min-w-0"><p className="break-all text-sm font-black text-slate-950">{o.order_number}</p><p className="mt-1 text-sm text-slate-600">{o.customer_name}</p><p className="mt-1 text-xs text-slate-400">{new Date(o.created_at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})}</p></div><div className="text-right"><p className="text-lg font-black text-slate-950">{formatMoney(Number(o.total),o.currency)}</p><span className="mt-1 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold capitalize text-amber-800">{statusLabel[o.status]||o.status.replaceAll("_"," ")}</span></div></div>
    <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
     <div><p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Customer & fulfilment</p><a href={"tel:"+o.customer_phone} className="inline-flex items-center gap-2 text-sm font-bold text-slate-800"><Phone size={14}/>{o.customer_phone}</a><button onClick={()=>copy(o.customer_phone)} className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">{copied===o.customer_phone?<Check size={12}/>:<Copy size={12}/>}Copy</button><p className="mt-3 flex items-start gap-2 text-sm text-slate-600"><MapPin size={15} className="mt-0.5 shrink-0"/><span>{o.fulfillment_method==="pickup"?"Customer will collect this order":o.delivery_address||"No delivery address supplied"}</span></p></div>
     <div><p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">Items ordered</p>{o.items.length?<div className="space-y-2">{o.items.map((item,i)=><div key={i} className="flex justify-between gap-3 text-sm"><span className="min-w-0 text-slate-700"><span className="font-bold">{item.quantity} ×</span> {item.product_name}</span><span className="shrink-0 font-semibold text-slate-900">{formatMoney(Number(item.line_total),o.currency)}</span></div>)}</div>:<p className="text-xs text-slate-400">Item details unavailable</p>}</div>
    </div>
    <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-white px-3 py-1.5 font-bold text-slate-600">Payment: {o.payment_status||"unpaid"}</span><span className="rounded-full bg-white px-3 py-1.5 font-bold capitalize text-slate-600">{o.fulfillment_method==="pickup"?"Pickup":"Delivery"}</span></div><div className="flex items-center gap-2"><span className="text-xs font-bold text-slate-500">Update status</span><OrderStatusControl orderId={o.id} initial={o.status}/></div></div>
   </article>):<div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center"><ShoppingBag size={30} className="mx-auto text-slate-300"/><p className="mt-3 font-bold text-slate-800">{orders.length?"No matching orders":"No orders yet"}</p><p className="mt-1 text-sm text-slate-500">{orders.length?"Try another search or filter.":"Customer orders will appear here when someone checks out."}</p></div>}
  </div>
 </div>;
}
