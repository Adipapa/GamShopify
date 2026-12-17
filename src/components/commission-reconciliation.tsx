"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";

type Payment={id:string;owner_id:string;provider:string;provider_reference:string|null;amount:number;currency:string;platform_fee_amount:number;provider_fee_share_amount:number|null;vendora_net_commission_amount:number|null;merchant_net_amount:number|null;settlement_status:string;provider_settlement_reference:string|null;settlement_note?:string|null;paid_at:string|null};
type Props={payments:Payment[];merchantNames:Record<string,string>};
const money=(value:number,currency="GMD")=>new Intl.NumberFormat("en-GM",{style:"currency",currency}).format(value);
const date=(value?:string|null)=>value?new Intl.DateTimeFormat("en-GB",{dateStyle:"medium"}).format(new Date(value)):"—";
export function CommissionReconciliation({payments,merchantNames}:Props){
 const router=useRouter();
 const [values,setValues]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState("");
 const [errors,setErrors]=useState<Record<string,string>>({});
 async function save(payment:Payment,status:"reconciled"|"exception"){
  const value=(values[payment.id]||"").trim();
  if(value.length<3){setErrors(current=>({...current,[payment.id]:status==="reconciled"?"Enter the provider settlement reference.":"Enter an exception reason."}));return;}
  setBusy(payment.id);setErrors(current=>({...current,[payment.id]:""}));
  try{
   const response=await fetch("/api/admin/payments/reconcile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({paymentId:payment.id,status,reference:status==="reconciled"?value:undefined,note:status==="exception"?value:undefined})});
   const body=await response.json();
   if(!response.ok)throw new Error(body.error||"Could not update settlement.");
   setValues(current=>({...current,[payment.id]:""}));router.refresh();
  }catch(e){setErrors(current=>({...current,[payment.id]:e instanceof Error?e.message:"Update failed"}));}
  finally{setBusy("");}
 }
 return <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[880px] text-left text-xs"><thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Provider reference</th><th className="p-3">Merchant</th><th className="p-3">Gross paid</th><th className="p-3">Gross fee</th><th className="p-3">Provider share</th><th className="p-3">Vendora net</th><th className="p-3">Merchant net</th><th className="p-3">Settlement</th><th className="p-3">Paid date</th><th className="p-3">Reconcile</th></tr></thead><tbody className="divide-y divide-slate-100">{payments.map(p=><tr key={p.id}><td className="p-3 font-mono">{p.provider_reference||p.id.slice(0,8)}</td><td className="p-3">{merchantNames[p.owner_id]||p.owner_id.slice(0,8)}</td><td className="p-3 font-semibold">{money(Number(p.amount),p.currency)}</td><td className="p-3 font-semibold">{money(Number(p.platform_fee_amount),p.currency)}</td><td className="p-3">{p.provider_fee_share_amount===null?"—":money(Number(p.provider_fee_share_amount),p.currency)}</td><td className="p-3 font-semibold">{p.vendora_net_commission_amount===null?"—":money(Number(p.vendora_net_commission_amount),p.currency)}</td><td className="p-3">{p.merchant_net_amount===null?"—":money(Number(p.merchant_net_amount),p.currency)}</td><td className="p-3"><span className={"rounded-full px-2 py-1 font-bold "+(p.settlement_status==="reconciled"?"bg-emerald-50 text-emerald-700":p.settlement_status==="exception"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-800")}>{p.settlement_status.replaceAll("_"," ")}</span>{p.provider_settlement_reference&&<p className="mt-1 font-mono text-[10px] text-slate-400">{p.provider_settlement_reference}</p>}{p.settlement_note&&<p className="mt-1 max-w-48 text-[10px] text-rose-700">{p.settlement_note}</p>}</td><td className="p-3 text-slate-500">{date(p.paid_at)}</td><td className="p-3"><div className="flex min-w-56 flex-col gap-2"><input value={values[p.id]||""} onChange={e=>setValues(current=>({...current,[p.id]:e.target.value}))} placeholder="Settlement reference / note" className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs"/><div className="flex gap-1.5"><button disabled={busy===p.id} onClick={()=>save(p,"reconciled")} className="rounded-lg bg-emerald-700 px-2.5 py-2 text-[10px] font-bold text-white disabled:opacity-50">{busy===p.id?"Saving…":"Confirm settled"}</button><button disabled={busy===p.id} onClick={()=>save(p,"exception")} className="rounded-lg border border-rose-200 px-2.5 py-2 text-[10px] font-bold text-rose-700 disabled:opacity-50">Flag issue</button></div>{errors[p.id]&&<p role="alert" className="max-w-56 text-[10px] text-rose-700">{errors[p.id]}</p>}</div></td></tr>)}</tbody></table>{payments.length===0&&<p className="py-6 text-center text-sm text-slate-500">No provider-confirmed customer order payments with commission data yet. This will populate when the Modem Pay order-payment split flow is enabled and its webhook writes the settlement values.</p>}</div>;
}