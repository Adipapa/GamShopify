"use client";
import {useMemo,useState} from "react";
import {Search,Save,Boxes,AlertTriangle} from "lucide-react";
type Product={id:string;name:string;stock_quantity:number;is_active:boolean;attributes:unknown};
function getVariantMap(product:Product):Record<string,number>|null{
 const attrs=product.attributes&&typeof product.attributes==="object"?product.attributes as {stockByVariant?:unknown}:{};
 return attrs.stockByVariant&&typeof attrs.stockByVariant==="object"&&!Array.isArray(attrs.stockByVariant)?attrs.stockByVariant as Record<string,number>:null;
}
export function InventoryManagement({products}:{products:Product[]}){
 const initial=Object.fromEntries(products.map(product=>[product.id,getVariantMap(product)?Object.fromEntries(Object.entries(getVariantMap(product)!).map(([key,value])=>[key,String(value)])):String(product.stock_quantity)]));
 const [drafts,setDrafts]=useState<Record<string,string|Record<string,string>>>(initial);
 const [query,setQuery]=useState("");const [filter,setFilter]=useState("all");const [saving,setSaving]=useState<string|null>(null);const [feedback,setFeedback]=useState<Record<string,string>>({});
 const currentTotal=(product:Product)=>{const draft=drafts[product.id];return getVariantMap(product)?Object.values(draft as Record<string,string>).reduce((sum,value)=>sum+Math.max(0,Math.floor(Number(value)||0)),0):Math.max(0,Math.floor(Number(draft)||0));};
 const rows=useMemo(()=>products.filter(product=>{
  const matches=product.name.toLowerCase().includes(query.trim().toLowerCase());const total=currentTotal(product);
  return matches&&(filter==="all"||(filter==="low"&&total>0&&total<=5)||(filter==="out"&&total===0));
 }).sort((a,b)=>currentTotal(a)-currentTotal(b)),[products,query,filter,drafts]);
 const low=products.filter(p=>currentTotal(p)>0&&currentTotal(p)<=5).length;const out=products.filter(p=>currentTotal(p)===0).length;
 async function save(product:Product){
  setSaving(product.id);setFeedback(current=>({...current,[product.id]:""}));
  try{
   const draft=drafts[product.id];const variantMap=getVariantMap(product);
   const payload=variantMap?{variantStock:Object.fromEntries(Object.entries(draft as Record<string,string>).map(([key,value])=>[key,Math.max(0,Math.floor(Number(value)||0))]))}:{stockQuantity:Math.max(0,Math.floor(Number(draft)||0))};
   const response=await fetch("/api/products/"+product.id+"/inventory",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
   const body=await response.json();if(!response.ok)throw new Error(body.error||"Could not update inventory.");
   setFeedback(current=>({...current,[product.id]:"Stock updated successfully."}));
  }catch(error){setFeedback(current=>({...current,[product.id]:error instanceof Error?error.message:"Could not update stock."}));}
  finally{setSaving(null);}
 }
 return <div className="mt-6">
  <div className="grid grid-cols-3 gap-2 sm:gap-3">
   {[{label:"Products tracked",value:products.length},{label:"Low stock",value:low},{label:"Out of stock",value:out}].map((item,i)=><div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4"><p className="text-[10px] font-semibold text-slate-500 sm:text-xs">{item.label}</p><p className={"mt-1 text-xl font-black sm:text-2xl "+(i===1?"text-amber-700":i===2?"text-rose-700":"text-slate-900")}>{item.value}</p></div>)}
  </div>
  <div className="mt-5 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_auto]">
   <label className="relative"><span className="sr-only">Search products</span><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a product…" className="min-h-11 w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm"/></label>
   <select aria-label="Filter inventory" value={filter} onChange={e=>setFilter(e.target.value)} className="min-h-11 rounded-lg border border-slate-200 px-3 text-sm font-semibold"><option value="all">All products</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
  </div>
  <div className="mt-4 space-y-3">{rows.map(product=>{
   const variantMap=getVariantMap(product);const draft=drafts[product.id];const total=currentTotal(product);
   return <article key={product.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate text-sm font-black sm:text-base">{product.name}</h2><p className="mt-1 text-xs text-slate-500">{variantMap?"Variant-level inventory":"Shared product inventory"} · {total} units available</p></div><span className={"shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold "+(total===0?"bg-rose-50 text-rose-700":total<=5?"bg-amber-50 text-amber-800":"bg-emerald-50 text-emerald-700")}>{total===0?"Out of stock":total<=5?"Low stock":"In stock"}</span></div>
    {variantMap?<div className="mt-4 grid gap-2 sm:grid-cols-2">{Object.entries(variantMap).map(([key,value])=>{const [size,color]=key.split("|");return <label key={key} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3"><span className="min-w-0 flex-1 text-xs font-semibold text-slate-700">{[size!=="~"&&"Size "+size,color!=="~"&&"Colour "+color].filter(Boolean).join(" · ")||"Default option"}</span><input type="number" min="0" max="10000000" step="1" value={(draft as Record<string,string>)[key]??String(value)} onChange={e=>setDrafts(current=>({...current,[product.id]:{...(current[product.id] as Record<string,string>),[key]:e.target.value}}))} className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-2 text-right text-sm font-bold"/></label>})}</div>:<label className="mt-4 block text-xs font-semibold text-slate-600">Available quantity<input type="number" min="0" max="10000000" step="1" value={draft as string} onChange={e=>setDrafts(current=>({...current,[product.id]:e.target.value}))} className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold sm:max-w-xs"/></label>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">{feedback[product.id]||"Changes are saved when you tap Save stock."}</p><button type="button" onClick={()=>save(product)} disabled={saving===product.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"><Save size={14}/>{saving===product.id?"Saving…":"Save stock"}</button></div>
   </article>;
  })}{!rows.length&&<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center"><Boxes size={24} className="mx-auto text-slate-300"/><p className="mt-2 text-sm font-bold">No matching products</p></div>}</div>
  <p className="mt-5 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800"><AlertTriangle size={16} className="mt-0.5 shrink-0"/>Low stock means 5 units or fewer. Order checkout reserves stock immediately; cancelling an order restores the quantity once.</p>
 </div>;
}
