"use client";
import {useEffect,useState} from "react";
import {useParams} from "next/navigation";
import {Loader2,CheckCircle2,AlertCircle} from "lucide-react";
export default function CheckoutReturnPage(){
 const params=useParams<{slug:string}>();
 const [session,setSession]=useState("");
 const [cancelled,setCancelled]=useState(false);
 const [status,setStatus]=useState(cancelled?"cancelled":"pending");
 const [message,setMessage]=useState(cancelled?"Payment was cancelled. No order has been created.":"We are confirming your payment with Modem Pay. Please keep this page open.");
 useEffect(()=>{const query=new URLSearchParams(window.location.search);setSession(query.get("session")||"");setCancelled(query.get("payment")==="cancelled");},[]);
 useEffect(()=>{
  if(!session)return;
  let active=true;let attempts=0;
  const check=async()=>{
   try{
    const response=await fetch("/api/modem/checkout-session/status?session="+encodeURIComponent(session),{cache:"no-store"});
    const body=await response.json();
    if(!response.ok)throw new Error(body.error||"Could not check payment status.");
    if(!active)return;
    setStatus(body.status||"pending");
    if(body.status==="paid"&&body.orderUrl){window.location.replace(body.orderUrl);return;}
    if(cancelled&&body.status==="pending"){setStatus("cancelled");setMessage("Payment was cancelled or not completed. We are checking for a final provider confirmation. No order has been created yet.");}
    if(body.status==="failed"||body.status==="cancelled"||body.status==="expired"){
     setMessage(body.status==="expired"?"This payment session expired. No order was created. Please return to the store and try again.":"Payment was not completed. No order has been created. Please return to the store to try again.");
     return;
    }
    attempts+=1;
    if(attempts<40)window.setTimeout(check,3000);
    else setMessage("We have not received payment confirmation yet. Do not pay again. Please refresh this page in a moment or contact support.");
   }catch(error){if(active)setMessage(error instanceof Error?error.message:"Payment status is temporarily unavailable.");}
  };
  void check();
  return()=>{active=false;};
 },[session,cancelled]);
 return <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-12"><section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
  {status==="paid"?<CheckCircle2 className="mx-auto text-emerald-600" size={42}/>:status==="failed"||status==="cancelled"||status==="expired"?<AlertCircle className="mx-auto text-amber-600" size={42}/>:<Loader2 className="mx-auto animate-spin text-slate-700" size={42}/>}
  <h1 className="mt-5 text-2xl font-black text-slate-900">{status==="paid"?"Payment confirmed":status==="failed"||status==="cancelled"||status==="expired"?"Payment not completed":"Confirming your payment"}</h1>
  <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
  <a href={"/shop/"+encodeURIComponent(params.slug)} className="mt-7 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Return to store</a>
 </section></main>;
}
