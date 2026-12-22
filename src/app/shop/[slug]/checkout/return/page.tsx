"use client";
import {useEffect,useState} from "react";
import {useParams} from "next/navigation";
import {Loader2,CheckCircle2,AlertCircle} from "lucide-react";
export default function CheckoutReturnPage(){
 const params=useParams<{slug:string}>();
 const [session,setSession]=useState("");
 const [cancelled,setCancelled]=useState(false);
 const [status,setStatus]=useState("pending");
 const [message,setMessage]=useState("We are confirming your payment with Modem Pay. Please keep this page open.");
 useEffect(()=>{const query=new URLSearchParams(window.location.search);setSession(query.get("session")||"");setCancelled(query.get("payment")==="cancelled");},[]);
 useEffect(()=>{
  if(!session)return;
  let active=true;let attempts=0;let timer:ReturnType<typeof setTimeout>|undefined;
  const check=async()=>{
   try{
    const response=await fetch("/api/modem/checkout-session/status?session="+encodeURIComponent(session),{cache:"no-store"});
    const body=await response.json();
    if(!active)return;
    if(body.status==="paid"&&body.orderUrl){setStatus("paid");window.location.replace(body.orderUrl);return;}
    if(response.status===503){
     setMessage(body.error||"Payment is confirmed. We are finishing your order. Do not pay again.");
    }else if(!response.ok){
     setMessage(body.error||"Payment status is temporarily unavailable. We are retrying.");
    }else{
     setStatus(body.status||"pending");
     if(body.status==="failed"||body.status==="cancelled"||body.status==="expired"){
      setMessage("Payment was not completed. No order was created. Please return to the store to try again.");
      return;
     }
     if(cancelled&&body.status==="pending")setMessage("Payment was cancelled or is still awaiting confirmation. We are checking with Modem Pay. Do not pay again.");
     else setMessage("We are confirming your payment with Modem Pay. Please keep this page open.");
    }
   }catch{
    if(active)setMessage("We temporarily could not reach the payment service. We are retrying; please do not pay again.");
   }
   attempts+=1;
   if(active&&attempts<48)timer=setTimeout(check,5000);
   else if(active)setMessage("We could not confirm the payment automatically. Do not pay again. Contact the store with your Modem Pay payment reference.");
  };
  void check();
  return()=>{active=false;if(timer)clearTimeout(timer);};
 },[session,cancelled]);
 return <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-12"><section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
  {status==="paid"?<CheckCircle2 className="mx-auto text-emerald-600" size={42}/>:status==="failed"||status==="cancelled"||status==="expired"?<AlertCircle className="mx-auto text-amber-600" size={42}/>:<Loader2 className="mx-auto animate-spin text-slate-700" size={42}/>}
  <h1 className="mt-5 text-2xl font-black text-slate-900">{status==="paid"?"Payment confirmed":status==="failed"||status==="cancelled"||status==="expired"?"Payment not completed":"Confirming your payment"}</h1>
  <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
  <a href={"/shop/"+encodeURIComponent(params.slug)} className="mt-7 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Return to store</a>
 </section></main>;
}
