"use client";
import {useState} from "react";

const fields=[
  {key:"website",label:"Website",placeholder:"https://yourbusiness.gm"},
  {key:"instagram",label:"Instagram",placeholder:"https://instagram.com/yourshop"},
  {key:"facebook",label:"Facebook",placeholder:"https://facebook.com/yourshop"},
  {key:"tiktok",label:"TikTok",placeholder:"https://tiktok.com/@yourshop"},
  {key:"youtube",label:"YouTube",placeholder:"https://youtube.com/@yourshop"},
  {key:"whatsapp",label:"WhatsApp",placeholder:"https://wa.me/220XXXXXXXX"},
] as const;

export function SocialLinksForm({initial}:{initial:Record<string,string>}){
 const [values,setValues]=useState<Record<string,string>>({...initial});
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function save(event:React.FormEvent){event.preventDefault();setBusy(true);setMessage("");try{
  const response=await fetch("/api/store/social-links",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(values)});
  const body=await response.json();if(!response.ok)throw new Error(body.error||"Could not save social links.");
  setMessage("Social links saved.");}catch(error){setMessage(error instanceof Error?error.message:"Could not save social links.");}finally{setBusy(false);}}
 return <form onSubmit={save} className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
  <div className="grid gap-5 sm:grid-cols-2">{fields.map(field=><label key={field.key} className="block text-sm font-bold text-slate-700">{field.label}<input type="url" inputMode="url" value={values[field.key]||""} onChange={event=>setValues(current=>({...current,[field.key]:event.target.value}))} placeholder={field.placeholder} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/></label>)}</div>
  <div className="mt-6 flex flex-wrap items-center gap-4"><button disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?"Saving…":"Save social links"}</button>{message&&<p role="status" className="text-sm text-slate-600">{message}</p>}</div>
 </form>;
}
