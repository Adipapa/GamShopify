import {createAdminClient} from "@/lib/supabase/admin";
import {CommissionReconciliation} from "@/components/commission-reconciliation";
import {AdminPayoutRetryButton} from "@/components/admin-payout-retry-button";

const money=(value:number,currency="GMD")=>new Intl.NumberFormat("en-GM",{style:"currency",currency}).format(value);
const date=(value?:string|null)=>value?new Intl.DateTimeFormat("en-GB",{dateStyle:"medium"}).format(new Date(value)):"—";
const badge=(status:string)=>status==="reconciled"?"bg-emerald-50 text-emerald-700":status==="exception"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-800";

export async function AdminPlatformOperations(){
 const db=createAdminClient();
 const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
 const [storesResult,merchantsResult,ordersResult,subscriptionsResult,paymentsResult,payoutsResult,healthResult]=await Promise.all([
  db.from("stores").select("id,owner_id,name,slug,status,created_at,updated_at").order("created_at",{ascending:false}).limit(3000),
  db.from("merchants").select("owner_id,business_name,phone,created_at").order("created_at",{ascending:false}).limit(3000),
  db.from("orders").select("id,store_id,owner_id,status,payment_status,created_at,total,currency").gte("created_at",since).limit(5000),
  db.from("subscriptions").select("id,owner_id,status").limit(5000),
  db.from("payments").select("id,owner_id,order_id,provider,provider_reference,amount,currency,status,paid_at,platform_fee_bps,platform_fee_amount,provider_fee_share_amount,vendora_net_commission_amount,merchant_net_amount,settlement_status,provider_settlement_reference,settlement_at,settlement_note").eq("status","paid").not("platform_fee_amount","is",null).order("paid_at",{ascending:false}).limit(1000),
  db.from("vendor_payouts").select("id,order_id,owner_id,store_id,amount,currency,network,account_number_last4,provider_reference,status,error_message,created_at,paid_at").order("created_at",{ascending:false}).limit(30),
  db.from("stores").select("id",{count:"exact",head:true})
 ]);
 const errors=[storesResult.error,merchantsResult.error,ordersResult.error,subscriptionsResult.error,paymentsResult.error,payoutsResult.error,healthResult.error].filter(Boolean);
 const stores=storesResult.data??[],merchants=merchantsResult.data??[],orders=ordersResult.data??[],subscriptions=subscriptionsResult.data??[],commissions=paymentsResult.data??[],payouts=payoutsResult.data??[];
 const orderCounts=new Map<string,number>(),lastOrder=new Map<string,string>();
 for(const order of orders){orderCounts.set(order.store_id,(orderCounts.get(order.store_id)??0)+1);const current=lastOrder.get(order.store_id);if(!current||new Date(order.created_at)>new Date(current))lastOrder.set(order.store_id,order.created_at);}
 const merchantNames=new Map(merchants.map(m=>[m.owner_id,m.business_name||"Unnamed merchant"] as const));
 const storeCounts=new Map<string,number>();
 for(const store of stores)storeCounts.set(store.owner_id,(storeCounts.get(store.owner_id)??0)+1);
 const merchantOrderCounts=new Map<string,number>();
 for(const order of orders)merchantOrderCounts.set(order.owner_id,(merchantOrderCounts.get(order.owner_id)??0)+1);
 const activeStoreIds=new Set(stores.filter(s=>s.status==="published").map(s=>s.id));
 const orders30=orders.length;
 const activeMerchants30=new Set(orders.map(o=>o.owner_id)).size;
 const inactive=stores.filter(store=>store.status==="published"&&new Date(store.created_at).getTime()<Date.now()-30*24*60*60*1000&&!lastOrder.has(store.id)).slice(0,10);
 const paidSubs=subscriptions.filter(s=>s.status==="active").length;
 const trialSubs=subscriptions.filter(s=>s.status==="trialing").length;
 const pendingSettlement=commissions.filter(p=>p.settlement_status!=="reconciled").length;
 const exceptions=commissions.filter(p=>p.settlement_status==="exception").length;
 const feeTotals=new Map<string,number>();
 for(const payment of commissions){const currency=payment.currency||"GMD";feeTotals.set(currency,(feeTotals.get(currency)??0)+Number(payment.platform_fee_amount||0));}
 const recent=commissions.slice(0,12);
 const pendingPayouts=payouts.filter(p=>["initiating","awaiting_balance","pending","pending_review","queued","held_minimum"].includes(p.status)).length;
 return <section id="platform-operations" className="mt-6 space-y-4">
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
   <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-violet-700">Operations</p><h2 className="mt-1 text-xl font-black">Platform activity & health</h2><p className="mt-1 text-xs text-slate-500">Merchant and store activity over the last 30 days.</p></div><span className={"rounded-full px-3 py-1.5 text-xs font-bold "+(errors.length?"bg-rose-50 text-rose-700":"bg-emerald-50 text-emerald-700")}>{errors.length?"Data check needs attention":"Database queries responding"}</span></div>
   <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
    {[["Published stores",activeStoreIds.size],["Orders · 30 days",orders30],["Active merchants · 30 days",activeMerchants30],["Paid subscriptions",paidSubs]].map(([label,value])=><div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-500">{label}</p><p className="mt-2 text-2xl font-black tabular-nums">{value}</p></div>)}
   </div>
   <div className="mt-4"><h3 className="text-sm font-black">Recent merchant activity</h3><p className="mt-1 text-xs text-slate-500">Orders and storefront footprint during the last 30 days.</p><div className="mt-2 overflow-x-auto"><table className="w-full min-w-[540px] text-left text-xs"><thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Merchant</th><th className="p-3">Stores</th><th className="p-3">Orders · 30 days</th><th className="p-3">Joined</th></tr></thead><tbody className="divide-y divide-slate-100">{merchants.slice(0,12).map(merchant=><tr key={merchant.owner_id}><td className="p-3 font-semibold">{merchant.business_name||"Unnamed merchant"}</td><td className="p-3">{storeCounts.get(merchant.owner_id)??0}</td><td className="p-3"><span className={`rounded-full px-2 py-1 font-bold ${(merchantOrderCounts.get(merchant.owner_id)??0)>0?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-600"}`}>{merchantOrderCounts.get(merchant.owner_id)??0}</span></td><td className="p-3 text-slate-500">{date(merchant.created_at)}</td></tr>)}</tbody></table>{merchants.length===0&&<p className="py-4 text-center text-xs text-slate-500">No merchant accounts found.</p>}</div></div>
   <div className="mt-4 grid gap-3 sm:grid-cols-2">
    <div className="rounded-xl border border-slate-200 p-3"><p className="text-xs font-bold text-slate-800">Application data checks</p><p className="mt-1 text-xs text-slate-500">{errors.length?errors.map(e=>e?.message).join(" · "):"Stores, merchants, orders, subscriptions and commission records queried successfully."}</p></div>
    <div className="rounded-xl border border-slate-200 p-3"><p className="text-xs font-bold text-slate-800">Subscription activity</p><p className="mt-1 text-xs text-slate-500">{trialSubs} active trials · {paidSubs} active paid subscriptions. Subscription income is shown separately in Subscription Financials.</p></div>
   </div>
  </div>
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
   <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-amber-700">Retention</p><h3 className="mt-1 text-lg font-black">Inactive published stores</h3><p className="mt-1 text-xs text-slate-500">Published stores older than 30 days with no order activity in the last 30 days.</p></div><span className="text-sm font-bold text-slate-600">{inactive.length} shown</span></div>
   {inactive.length?<div className="mt-3 divide-y divide-slate-100">{inactive.map(store=><div key={store.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div className="min-w-0"><p className="truncate text-sm font-bold">{store.name}</p><p className="truncate text-xs text-slate-500">{merchantNames.get(store.owner_id)||store.owner_id.slice(0,8)} · /shop/{store.slug}</p></div><div className="text-right"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">No recent orders</span><p className="mt-1 text-[10px] text-slate-400">Published {date(store.created_at)}</p></div></div>)}</div>:<p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">No older published stores without recent order activity were found.</p>}
  </div>
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
   <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Vendor settlements</p><h3 className="mt-1 text-lg font-black">Automatic payout activity</h3><p className="mt-1 text-xs text-slate-500">Paid vendor payouts are sent only after Modem Pay confirms enough settled payout balance is available. Queued payouts are retried automatically every five minutes.</p></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">{pendingPayouts} awaiting payout or settlement</span></div>
   <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Merchant</th><th className="p-3">Payout</th><th className="p-3">Wallet</th><th className="p-3">Status</th><th className="p-3">Provider reference</th><th className="p-3">Date</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{payouts.map(p=><tr key={p.id}><td className="p-3 font-semibold">{merchantNames.get(p.owner_id)||p.owner_id.slice(0,8)}</td><td className="p-3 font-bold">{money(Number(p.amount),p.currency)}</td><td className="p-3">{p.network==="1002"?"Afrimoney":"Wave"} ···· {p.account_number_last4||"—"}</td><td className="p-3"><span className={"rounded-full px-2 py-1 font-bold "+(p.status==="completed"?"bg-emerald-50 text-emerald-700":p.status==="failed"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-800")}>{p.status.replaceAll("_"," ")}</span>{p.error_message&&<p className="mt-1 max-w-56 text-[10px] text-rose-700">{p.error_message}</p>}</td><td className="p-3 font-mono">{p.provider_reference||"—"}</td><td className="p-3 text-slate-500">{date(p.paid_at||p.created_at)}</td><td className="p-3">{["failed","initiating"].includes(p.status)?<AdminPayoutRetryButton orderId={p.order_id}/>:<span className="text-slate-400">—</span>}</td></tr>)}</tbody></table>{payouts.length===0&&<p className="py-5 text-center text-sm text-slate-500">No vendor payouts have been initiated yet.</p>}</div>
  </div>
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
   <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Marketplace finance</p><h3 className="mt-1 text-lg font-black">Automated order allocation</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">Verified customer payments and vendor transfers are matched automatically. The 7.5% Vendora Commission applies to product subtotal only; delivery is passed through to the vendor.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">7.5% of product subtotal</span></div>
   <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
    <div className="rounded-xl bg-emerald-50 p-3"><p className="text-[10px] font-bold uppercase text-emerald-800">Vendora commission</p><p className="mt-2 text-xl font-black text-emerald-950">{money(feeTotals.get("GMD")??0)}</p><p className="mt-1 text-[10px] text-emerald-800">{commissions.length} paid payments with fee data</p></div>
    <div className="rounded-xl bg-amber-50 p-3"><p className="text-[10px] font-bold uppercase text-amber-800">Awaiting vendor payout</p><p className="mt-2 text-xl font-black text-amber-950">{pendingSettlement}</p></div>
    <div className="rounded-xl bg-rose-50 p-3"><p className="text-[10px] font-bold uppercase text-rose-800">Exceptions</p><p className="mt-2 text-xl font-black text-rose-950">{exceptions}</p></div>
    <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-500">Paid subscription base</p><p className="mt-2 text-xl font-black">{paidSubs}</p><p className="mt-1 text-[10px] text-slate-500">Tracked separately</p></div>
   </div>
   <CommissionReconciliation payments={recent} merchantNames={Object.fromEntries(merchantNames)}/>
   <p className="mt-3 text-[10px] leading-4 text-slate-500">A completed vendor transfer automatically closes the order allocation. Modem Pay's separate settlement of Vendora's central balance remains a provider-level process and is not falsely marked complete here.</p>
  </div>
 </section>;
}
