"use client";
import {useState} from "react";
import {Star,Send,Loader2,CheckCircle2} from "lucide-react";
export function ReviewForm({orderNumber,token,productId,productName}:{orderNumber:string;token:string;productId:string;productName:string}){
 const [rating,setRating]=useState(5);const [title,setTitle]=useState("");const [body,setBody]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setMessage("");try{const r=await fetch("/api/public/reviews",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderNumber,token,productId,rating,title,body})});const b=await r.json();if(!r.ok)throw new Error(b.error||"Could not submit review.");setMessage(b.message||"Review submitted.");}catch(e){setError(e instanceof Error?e.message:"Could not submit review.");}finally{setBusy(false);}}
 if(message)return <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={16} className="mr-2 inline"/>{message}</div>;
 return <form onSubmit={submit} className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
  <p className="text-sm font-bold text-slate-900">Review {productName}</p>
  <div className="mt-3 flex items-center gap-1" role="group" aria-label="Your rating">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={n+" star"+(n===1?"":"s")} aria-pressed={rating===n} onClick={()=>setRating(n)} className="rounded p-1"><Star size={25} fill={n<=rating?"#f59e0b":"none"} color={n<=rating?"#f59e0b":"#cbd5e1"}/></button>)}</div>
  <label className="mt-3 block text-xs font-semibold text-slate-600">Headline (optional)<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} placeholder="Summarise your experience" className="mt-1 min-h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"/></label>
  <label className="mt-3 block text-xs font-semibold text-slate-600">Your review<textarea required minLength={10} maxLength={1500} rows={3} value={body} onChange={e=>setBody(e.target.value)} placeholder="What did you think of this product?" className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-sm"/></label>
  {error&&<p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
  <button disabled={busy||body.trim().length<10} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy?<Loader2 size={15} className="animate-spin"/>:<Send size={15}/>} Submit review</button>
  <p className="mt-2 text-[11px] text-slate-500">Verified purchase · Reviews are checked by the store before appearing publicly.</p>
 </form>;
}
