"use client";
import {useEffect,useMemo,useState} from "react";

type ProductData={id:string;name:string;description:string|null;price:number;stock_quantity:number;is_active:boolean;images:string[]|null;attributes:unknown};
export function ProductForm({storeId,product,onSaved}:{storeId:string;product?:ProductData;onSaved?:()=>void}) {
 const attrs=product?.attributes&&typeof product.attributes==="object"?product.attributes as {sizes?:unknown;colors?:unknown}:{sizes:undefined,colors:undefined};
 const [name,setName]=useState(product?.name??"");
 const [description,setDescription]=useState(product?.description??"");
 const [category,setCategory]=useState(typeof (product?.attributes as {category?:unknown}|null)?.category==="string"?(product?.attributes as {category:string}).category:"");
 const [price,setPrice]=useState(String(product?.price??""));
 const [stock,setStock]=useState(String(product?.stock_quantity??"0"));
 const [active,setActive]=useState(product?.is_active??true);
 const [sizes,setSizes]=useState(Array.isArray(attrs.sizes)?attrs.sizes.filter((x):x is string=>typeof x==="string").join(", "):"");
 const [colors,setColors]=useState(Array.isArray(attrs.colors)?attrs.colors.filter((x):x is string=>typeof x==="string").join(", "):"");
 const [files,setFiles]=useState<File[]>([]);
 const [retainedImages,setRetainedImages]=useState<string[]>(product?.images??[]);
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [success,setSuccess]=useState("");
 const previews=useMemo(()=>files.map(file=>URL.createObjectURL(file)),[files]);
 useEffect(()=>()=>previews.forEach(url=>URL.revokeObjectURL(url)),[previews]);
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setSuccess("");
  try{
   const data=new FormData();data.set("storeId",storeId);data.set("name",name);data.set("description",description);data.set("category",category.trim());data.set("price",price);data.set("stockQuantity",stock);data.set("isActive",String(active));
   data.set("sizes",JSON.stringify(sizes.split(",").map(value=>value.trim()).filter(Boolean)));
   data.set("colors",JSON.stringify(colors.split(",").map(value=>value.trim()).filter(Boolean)));
   data.set("existingImages",JSON.stringify(retainedImages));files.forEach(file=>data.append("images",file));
   const response=await fetch(product?"/api/products/"+product.id:"/api/products",{method:product?"PUT":"POST",body:data});
   const body=await response.json();if(!response.ok)throw new Error(body.error??"Could not save product");
   setSuccess(product?"Product updated.":"Product added.");if(onSaved)onSaved();else window.location.reload();
  }catch(reason){setError(reason instanceof Error?reason.message:"Could not save product");}
  finally{setBusy(false);}
 }
 return <form onSubmit={submit} className="grid min-w-0 gap-4 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-2 sm:p-5">
  <label className="text-xs font-bold text-slate-600 sm:col-span-2">Product name<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="Product name" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/></label>
  <label className="text-xs font-bold text-slate-600">Category (optional)<input maxLength={80} value={category} onChange={e=>setCategory(e.target.value)} placeholder="e.g. Clothing, Electronics, Home & Living" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/><span className="mt-1 block font-normal text-slate-500">Enter your own category, or leave this blank.</span></label>
  <label className="text-xs font-bold text-slate-600 sm:col-span-2">Description (optional)<textarea maxLength={5000} rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe the product, material, features, care instructions..." className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/></label>
  <label className="text-xs font-bold text-slate-600">Price (D)<input required min="0" step="0.01" type="number" value={price} onChange={e=>setPrice(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/></label>
  <label className="text-xs font-bold text-slate-600">Stock quantity<input min="0" step="1" type="number" value={stock} onChange={e=>setStock(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/></label>
  <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} className="h-4 w-4"/> Product is active and visible to customers</label>
  <label className="text-xs font-bold text-slate-600 sm:col-span-2">Sizes (optional)<input value={sizes} onChange={e=>setSizes(e.target.value)} placeholder="e.g. XS, S, M, L, XL or 38, 39, 40" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/><span className="mt-1 block font-normal text-slate-500">Separate sizes with commas. Leave blank if not applicable.</span></label>
  <label className="text-xs font-bold text-slate-600 sm:col-span-2">Available colours (optional)<input value={colors} onChange={e=>setColors(e.target.value)} placeholder="e.g. Black, White, Navy Blue, Red" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal"/><span className="mt-1 block font-normal text-slate-500">Enter the colours customers can actually order, separated by commas. Leave blank if this product has no colour choices.</span></label>
  <div className="sm:col-span-2"><label className="text-xs font-bold text-slate-600">Product photos (up to 5, 5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e=>setFiles(Array.from(e.target.files??[]).slice(0,Math.max(0,5-retainedImages.length)))} className="mt-2 block w-full text-sm"/></label>
   <div className="mt-3 flex flex-wrap gap-3">{retainedImages.map((url,index)=><div key={url} className="relative"><img src={url} alt={`Saved product photo ${index+1}`} className="h-20 w-20 rounded-lg border object-cover"/><button type="button" onClick={()=>setRetainedImages(current=>current.filter(item=>item!==url))} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-xs font-bold text-white" aria-label="Remove photo">×</button>{index===0&&<span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">Main photo</span>}</div>)}{previews.map((url,index)=><div key={url} className="relative"><img src={url} alt={`New product photo ${index+1}`} className="h-20 w-20 rounded-lg border object-cover"/><span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-white">New photo</span></div>)}</div>
  </div>
  <div className="sm:col-span-2"><button disabled={busy} className="min-h-12 w-full rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">{busy?"Saving…":product?"Save product changes":"Add product"}</button>{error&&<p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}{success&&<p role="status" className="mt-2 text-sm text-emerald-700">{success}</p>}</div>
 </form>;
}