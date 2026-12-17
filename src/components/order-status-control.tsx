"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";

const options=[["pending","Pending"],["confirmed","Confirmed"],["processing","Processing"],["ready","Ready for pickup"],["out_for_delivery","Out for delivery"],["completed","Completed"],["cancelled","Cancelled"]] as const;

export function OrderStatusControl({orderId,initial}:{orderId:string;initial:string}){
  const router=useRouter();
  const [status,setStatus]=useState(initial);
  const [nextStatus,setNextStatus]=useState("");
  const [reason,setReason]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function update(value:string,cancellationReason?:string){
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/orders/status",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId,status:value,cancellationReason})});
      const body=await response.json();
      if(!response.ok)throw new Error(body.error??"Could not update order");
      setStatus(value);setNextStatus("");setReason("");router.refresh();
    }catch(e){setError(e instanceof Error?e.message:"Update failed");}
    finally{setBusy(false);}
  }
  return <div className="min-w-0">
    <select disabled={busy||status==="cancelled"} value={nextStatus||status} onChange={e=>{const value=e.target.value;if(value==="cancelled"){setNextStatus(value);setError("");}else update(value);}} className="max-w-44 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs capitalize">
      {options.map(([value,label])=><option key={value} value={value}>{label}</option>)}
    </select>
    {nextStatus==="cancelled"&&<div className="mt-2 w-full min-w-52 rounded-xl border border-rose-200 bg-rose-50 p-3">
      <label className="block text-xs font-bold text-rose-900" htmlFor={"cancel-reason-"+orderId}>Why is this order being cancelled?</label>
      <textarea id={"cancel-reason-"+orderId} value={reason} onChange={e=>setReason(e.target.value)} maxLength={500} rows={2} placeholder="e.g. Customer requested cancellation" className="mt-2 w-full rounded-lg border border-rose-200 bg-white p-2 text-xs text-slate-800"/>
      <div className="mt-2 flex gap-2"><button disabled={busy||reason.trim().length<3} onClick={()=>update("cancelled",reason.trim())} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{busy?"Cancelling…":"Confirm cancellation"}</button><button disabled={busy} onClick={()=>{setNextStatus("");setReason("");}} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-900">Keep order</button></div>
    </div>}
    {error&&<p role="alert" className="mt-1 text-xs text-rose-600">{error}</p>}
  </div>;
}