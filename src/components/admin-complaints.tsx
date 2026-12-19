"use client";

import {useMemo,useState} from "react";
type Complaint={id:string;order_id:string;store_id:string;owner_id:string;order_number:string;customer_name:string;customer_phone:string;category:string;description:string;status:string;admin_resolution:string|null;admin_internal_note:string|null;created_at:string;store_name:string;owner_email:string};
const labels:Record<string,string>={not_received:"Order not received",wrong_item:"Wrong item",damaged_item:"Damaged item",quality_issue:"Product quality",refund_request:"Refund request",seller_conduct:"Seller conduct",payment_issue:"Payment issue",other:"Other"};
const date=(v:string)=>new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v));
export function AdminComplaints({initialComplaints}:{initialComplaints:Complaint[]}){
 const [rows,setRows]=useState(initialComplaints);const [filter,setFilter]=useState("open");const [query,setQuery]=useState("");
 const [drafts,setDrafts]=useState<Record<string,{status:string;resolution:string;internalNote:string}>>({});
 const [busy,setBusy]=useState("");const [message,setMessage]=useState("");const [error,setError]=useState("");
 const filtered=useMemo(()=>rows.filter(r=>(filter==="all"||r.status===filter)&&(!query.trim()||[r.order_number,r.customer_name,r.customer_phone,r.store_name,r.owner_email,r.description].some(v=>v.toLowerCase().includes(query.trim().toLowerCase())))),[rows,filter,query]);
 async function save(row:Complaint){
  const d=drafts[row.id]||{status:row.status,resolution:row.admin_resolution||"",internalNote:row.admin_internal_note||""};
  setBusy(row.id);setError("");setMessage("");
  try{const res=await fetch("/api/admin/complaints/"+row.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(d)});const body=await res.json();if(!res.ok)throw new Error(body.error||"Could not update complaint.");setRows(curr=>curr.map(x=>x.id===row.id?{...x,status:d.status,admin_resolution:d.resolution||null,admin_internal_note:d.internalNote||null}:x));setMessage("Complaint updated and recorded in the audit log.");}
  catch(e){setError(e instanceof Error?e.message:"Could not update complaint.");}finally{setBusy("");}
 }
 const draft=(r:Complaint)=>drafts[r.id]||{status:r.status,resolution:r.admin_resolution||"",internalNote:r.admin_internal_note||""};
 return <section id="customer-complaints" className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
  <div><p className="text-xs font-bold uppercase tracking-widest text-rose-700">Trust & safety</p><h2 className="mt-1 text-xl font-black">Customer complaints & disputes</h2><p className="mt-1 text-sm text-slate-500">Review order-linked complaints, request further information, record outcomes and keep an audit trail.</p></div>
  <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search order, customer, store or complaint…" className="rounded-xl border border-slate-200 px-4 py-3 text-sm"/><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option value="open">Open</option><option value="under_review">Under review</option><option value="awaiting_customer">Awaiting customer</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option><option value="all">All complaints</option></select></div>
  {error&&<p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}{message&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
  <div className="mt-4 space-y-4">{filtered.map(row=>{const d=draft(row);return <article key={row.id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
   <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold">Order {row.order_number} · {labels[row.category]||row.category}</p><p className="mt-1 text-xs text-slate-500">{row.customer_name} · {row.customer_phone}</p><p className="mt-1 text-xs text-slate-500">{row.store_name} · {row.owner_email} · {date(row.created_at)}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold capitalize text-amber-800">{row.status.replaceAll("_"," ")}</span></div>
   <p className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{row.description}</p>
   <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Case status<select value={d.status} onChange={e=>setDrafts(s=>({...s,[row.id]:{...d,status:e.target.value}}))} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="open">Open</option><option value="under_review">Under review</option><option value="awaiting_customer">Awaiting customer</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select></label><label className="text-xs font-semibold text-slate-600">Customer-facing outcome (required to close)<textarea value={d.resolution} onChange={e=>setDrafts(s=>({...s,[row.id]:{...d,resolution:e.target.value}}))} maxLength={2000} rows={3} placeholder="Explain the decision or next steps…" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label></div>
   <label className="mt-3 block text-xs font-semibold text-slate-600">Internal admin note (not shown to customer)<textarea value={d.internalNote} onChange={e=>setDrafts(s=>({...s,[row.id]:{...d,internalNote:e.target.value}}))} maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
   <button type="button" disabled={busy===row.id} onClick={()=>save(row)} className="mt-3 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busy===row.id?"Saving…":"Save case update"}</button>
   {row.admin_resolution&&<p className="mt-3 text-xs text-slate-600"><b>Previous customer outcome:</b> {row.admin_resolution}</p>}
  </article>})}{filtered.length===0&&<p className="rounded-xl border border-dashed border-slate-200 p-7 text-center text-sm text-slate-500">No complaints match this filter.</p>}</div>
 </section>;
}
