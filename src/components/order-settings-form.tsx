"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";

export function OrderSettingsForm({storeId,initial}:{storeId:string;initial:{accepting_orders:boolean;delivery_enabled:boolean;pickup_enabled:boolean}}){
 const router=useRouter();
 const [values,setValues]=useState(initial);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function save(){
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/store/order-settings",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({storeId,...values})});
   const body=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(body.error||"Could not save order settings.");
   setMessage("Order settings saved.");
   router.refresh();
  }catch(error){setMessage(error instanceof Error?error.message:"Could not save order settings.");}
  finally{setBusy(false);}
 }
 const toggle=(key:keyof typeof values,label:string,description:string)=><label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
  <span><strong className="block text-sm text-slate-900">{label}</strong><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span></span>
  <input type="checkbox" checked={values[key]} onChange={event=>setValues(current=>({...current,[key]:event.target.checked}))} className="mt-1 h-5 w-5 accent-blue-700"/>
 </label>;
 return <section className="mt-6 space-y-3">
  {toggle("accepting_orders","Accept new orders","Turn this off when your store is temporarily unable to take orders. Your published storefront remains visible.")}
  {toggle("delivery_enabled","Offer delivery","Customers can choose delivery and select one of your enabled delivery areas.")}
  {toggle("pickup_enabled","Offer store pickup","Customers can choose to collect their order from your store.")}
  <div className="flex flex-wrap items-center gap-3 pt-2"><button type="button" onClick={save} disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?"Saving…":"Save order settings"}</button>{message&&<p role="status" className="text-sm text-slate-600">{message}</p>}</div>
 </section>;
}
