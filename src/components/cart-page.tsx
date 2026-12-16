"use client";
import {useEffect,useMemo,useState} from "react";
import {ArrowLeft,Minus,Plus,ShoppingBag,Trash2,ShoppingCart} from "lucide-react";
import Image from "next/image";
type Product={id:string;name:string;slug:string;price:number;images:string[]|null;stock_quantity:number;attributes:unknown};
type Store={id:string;name:string;slug:string;currency:string;theme:unknown};
type Line={productId:string;quantity:number;size?:string;color?:string};
export function CartPage({store,products}:{store:Store;products:Product[]}){
 const [lines,setLines]=useState<Line[]>([]);const [loaded,setLoaded]=useState(false);
 const theme=(store.theme&&typeof store.theme==="object"?store.theme:{}) as {primaryColor?:string;accentColor?:string;backgroundColor?:string;template?:string};
 const primary=theme.primaryColor||"#0755e8";const accent=theme.accentColor||"#ff9f1c";const background=theme.backgroundColor||"#f8fafc";
 const key="vendora-cart-"+store.id;const legacyKey="gamshopify-cart-"+store.id;
 useEffect(()=>{try{const raw=localStorage.getItem(key)||localStorage.getItem(legacyKey)||"[]";const parsed=JSON.parse(raw);if(Array.isArray(parsed))setLines(parsed.filter((x):x is Line=>x&&typeof x.productId==="string"&&Number.isInteger(x.quantity)&&x.quantity>0));}catch{}setLoaded(true);},[key,legacyKey]);
 useEffect(()=>{if(loaded){if(lines.length)localStorage.setItem(key,JSON.stringify(lines));else localStorage.removeItem(key);}},[lines,loaded,key]);
 const rows=lines.map((line,index)=>({line,index,product:products.find(product=>product.id===line.productId)})).filter(row=>row.product);
 const total=useMemo(()=>rows.reduce((sum,row)=>sum+Number(row.product!.price)*row.line.quantity,0),[rows]);
 const count=rows.reduce((sum,row)=>sum+row.line.quantity,0);
 const money=(amount:number)=>new Intl.NumberFormat("en-GM",{style:"currency",currency:store.currency}).format(amount);
 function change(index:number,delta:number){setLines(current=>current.map((line,i)=>{if(i!==index)return line;const product=products.find(item=>item.id===line.productId);return {...line,quantity:Math.max(0,Math.min(product?.stock_quantity??30,line.quantity+delta))};}).filter(line=>line.quantity>0));}
 function remove(index:number){setLines(current=>current.filter((_,i)=>i!==index));}
 if(!loaded)return <main className="mx-auto max-w-5xl px-5 py-12">Loading your cart…</main>;
 return <main className="min-h-screen px-4 py-7 sm:px-6 sm:py-10" style={{backgroundColor:background}}>
  <div className="mx-auto max-w-5xl">
   <a href={"/shop/"+store.slug} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"><ArrowLeft size={16}/> Continue shopping</a>
   <header className="mt-7 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.22em]" style={{color:accent}}>{store.name}</p><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Your shopping cart</h1><p className="mt-2 text-sm text-slate-500">{count} {count===1?"item":"items"} selected</p></div>{rows.length>0&&<button type="button" onClick={()=>setLines([])} className="text-xs font-bold text-rose-600 hover:underline">Clear cart</button>}</header>
   {rows.length===0?<section className="mt-7 rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full" style={{backgroundColor:primary+"12",color:primary}}><ShoppingBag size={28}/></div><h2 className="mt-5 text-xl font-black text-slate-950">Your cart is empty</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">You haven’t added anything yet. Explore the store and find something you like.</p><a href={"/shop/"+store.slug+"#products"} className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white" style={{backgroundColor:primary}}>Browse products <ShoppingCart size={16}/></a></section>
   :<div className="mt-7 grid items-start gap-5 lg:grid-cols-[1fr_340px]">
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
     <div className="hidden grid-cols-[minmax(0,1fr)_120px_110px] gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-slate-400 sm:grid"><span>Product</span><span>Quantity</span><span className="text-right">Subtotal</span></div>
     {rows.map(({line,index,product})=><article key={product!.id+":"+(line.size||"")+":"+(line.color||"")+":"+index} className="grid gap-4 border-b border-slate-100 p-4 last:border-0 sm:grid-cols-[minmax(0,1fr)_120px_110px] sm:items-center sm:px-5">
      <div className="flex min-w-0 items-center gap-4"><a href={"/shop/"+store.slug+"/"+product!.slug} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-28">{product!.images?.[0]?<Image src={product!.images[0]} alt={product!.name} width={112} height={112} sizes="112px" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-[10px] text-slate-400">No image</div>}</a><div className="min-w-0"><a href={"/shop/"+store.slug+"/"+product!.slug} className="line-clamp-2 text-sm font-bold text-slate-950 hover:underline sm:text-base">{product!.name}</a>{line.size&&<p className="mt-1 text-xs text-slate-500">Size: {line.size}</p>}{line.color&&<p className="mt-1 text-xs text-slate-500">Colour: {line.color}</p>}<p className="mt-2 text-sm font-black" style={{color:primary}}>{money(Number(product!.price))}</p><p className={`mt-1 text-[11px] font-semibold ${product!.stock_quantity>0?"text-emerald-700":"text-rose-600"}`}>{product!.stock_quantity>0?product!.stock_quantity+" available":"Out of stock"}</p><button type="button" onClick={()=>remove(index)} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"><Trash2 size={12}/> Remove</button></div></div>
      <div className="flex items-center justify-between sm:justify-start"><span className="text-xs font-semibold text-slate-500 sm:hidden">Quantity</span><div className="flex items-center rounded-xl border border-slate-200"><button type="button" aria-label="Decrease quantity" onClick={()=>change(index,-1)} className="grid h-9 w-9 place-items-center text-slate-700 hover:bg-slate-50"><Minus size={14}/></button><span className="min-w-8 text-center text-xs font-black text-slate-900">{line.quantity}</span><button type="button" aria-label="Increase quantity" disabled={line.quantity>=product!.stock_quantity} onClick={()=>change(index,1)} className="grid h-9 w-9 place-items-center text-slate-700 hover:bg-slate-50 disabled:opacity-30"><Plus size={14}/></button></div></div>
      <div className="flex items-center justify-between sm:justify-end"><span className="text-xs font-semibold text-slate-500 sm:hidden">Subtotal</span><b className="text-sm text-slate-950">{money(Number(product!.price)*line.quantity)}</b></div>
     </article>)}
    </section>
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-6"><h2 className="text-lg font-black text-slate-950">Order summary</h2><div className="mt-5 flex justify-between text-sm text-slate-500"><span>Items ({count})</span><span>{money(total)}</span></div><div className="mt-4 flex justify-between border-t border-slate-100 pt-4 text-lg font-black text-slate-950"><span>Subtotal</span><span>{money(total)}</span></div><p className="mt-3 text-xs leading-5 text-slate-500">Delivery fees, if applicable, will be confirmed by the merchant.</p><a href={"/shop/"+store.slug+"/checkout"} className="mt-6 block rounded-xl px-5 py-4 text-center text-sm font-black text-white transition hover:brightness-110" style={{backgroundColor:primary}}>Proceed to checkout →</a><a href={"/shop/"+store.slug+"#products"} className="mt-3 block text-center text-xs font-bold text-slate-500 hover:text-slate-900">Continue shopping</a></aside>
   </div>}
   <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-400">{store.name} · Powered by Vendora</footer>
  </div>
 </main>;
}
