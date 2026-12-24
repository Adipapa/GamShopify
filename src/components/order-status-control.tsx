"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {Check,ChevronRight,Loader2,X} from "lucide-react";

type Props={orderId:string;initial:string;paymentStatus:string;fulfillmentMethod:string};
const labels:Record<string,string>={pending:"New order",confirmed:"Confirmed",processing:"Processing",ready:"Ready",out_for_delivery:"Out for delivery",completed:"Completed",cancelled:"Cancelled"};

export function OrderStatusControl({orderId,initial,paymentStatus,fulfillmentMethod}:Props){
  const router=useRouter();
  const [status,setStatus]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [showCancel,setShowCancel]=useState(false);
  const [reason,setReason]=useState("");
  useEffect(()=>{setStatus(initial);},[initial]);
  const isPickup=fulfillmentMethod==="pickup";
  const isPaid=String(paymentStatus??"").trim().toLowerCase()==="paid";
  const next=status==="pending"?"confirmed":status==="confirmed"?"processing":status==="processing"?"ready":status==="ready"&&!isPickup?"out_for_delivery":status==="ready"&&isPickup?"completed":status==="out_for_delivery"?"completed":null;
  const actionLabel=status==="pending"?"Confirm order":status==="confirmed"?"Start processing":status==="processing"?(isPickup?"Mark ready for collection":"Mark ready for dispatch"):status==="ready"?(isPickup?"Confirm collection":"Dispatch order"):status==="out_for_delivery"?"Mark delivered":null;
  async function update(value:string,cancellationReason?:string){
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/orders/status",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId,status:value,cancellationReason})});
      const body=await response.json();
      if(!response.ok)throw new Error(body.error??"Could not update order");
      setStatus(value);setShowCancel(false);setReason("");router.refresh();
    }catch(e){setError(e instanceof Error?e.message:"Update failed");}
    finally{setBusy(false);}
  }
  return <div className="min-w-0 space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      {!isPaid&&status!=="cancelled"?<span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">Awaiting payment · fulfilment locked</span>:status==="completed"?<span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><Check size={14}/> Completed</span>:status==="cancelled"?<span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"><X size={14}/> Cancelled</span>:actionLabel&&next?<button disabled={busy} onClick={()=>update(next)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-800 disabled:opacity-50">{busy?<Loader2 size={14} className="animate-spin"/>:<ChevronRight size={14}/>} {busy?"Updating…":actionLabel}</button>:<span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">{labels[status]||status}</span>}
      {status!=="cancelled"&&status!=="completed"&&<button disabled={busy} onClick={()=>setShowCancel(value=>!value)} className="min-h-10 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">Cancel</button>}
    </div>
    {showCancel&&<div className="w-full min-w-52 rounded-xl border border-rose-200 bg-rose-50 p-3">
      <label className="block text-xs font-bold text-rose-900" htmlFor={"cancel-reason-"+orderId}>Cancellation reason</label>
      <textarea id={"cancel-reason-"+orderId} value={reason} onChange={e=>setReason(e.target.value)} maxLength={500} rows={2} placeholder="e.g. Customer requested cancellation" className="mt-2 w-full rounded-lg border border-rose-200 bg-white p-2 text-xs text-slate-800"/>
      <div className="mt-2 flex flex-wrap gap-2"><button disabled={busy||reason.trim().length<3} onClick={()=>update("cancelled",reason.trim())} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{busy?"Cancelling…":"Confirm cancellation"}</button><button disabled={busy} onClick={()=>{setShowCancel(false);setReason("");}} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-900">Keep order</button></div>
    </div>}
    {error&&<p role="alert" className="max-w-xs text-xs text-rose-600">{error}</p>}
  </div>;
}