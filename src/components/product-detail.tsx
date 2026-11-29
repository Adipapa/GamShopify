"use client";
import {useState} from "react";
type Product={id:string;name:string;description:string|null;price:number;images:string[]|null;stock_quantity:number;attributes:unknown};
type Store={id:string;name:string;slug:string;currency:string};
export function ProductDetail({store,product}:{store:Store;product:Product}){
 const attrs=product.attributes&&typeof product.attributes==="object"?product.attributes as {sizes?:unknown}:{sizes:undefined};
 const sizes=Array.isArray(attrs.sizes)?attrs.sizes.filter((size):size is string=>typeof size==="string"):[];
 const [size,setSize]=useState("");const [quantity,setQuantity]=useState(1);const [photo,setPhoto]=useState(0);const [fullscreen,setFullscreen]=useState(false);

 const images=product.images??[];const money=(amount:number)=>new Intl.NumberFormat("en-GM",{style:"currency",currency:store.currency}).format(amount);
 function addToCart(){if(sizes.length&&!size){alert("Please select a size first.");return;}const key="gamshopify-cart-"+store.id;let current:{productId:string;quantity:number;size?:string}[]=[];try{current=JSON.parse(localStorage.getItem(key)||"[]");}catch{}const match=current.find(x=>x.productId===product.id&&x.size===(size||undefined));if(match)match.quantity=Math.min(product.stock_quantity,match.quantity+quantity);else current.push({productId:product.id,quantity,...(size?{size}:{})});localStorage.setItem(key,JSON.stringify(current));window.location.href="/shop/"+store.slug+"#cart";}
 function buyNow(){if(sizes.length&&!size){alert("Please select a size first.");return;}window.location.href="/shop/"+store.slug+"/checkout?productId="+encodeURIComponent(product.id)+"&quantity="+quantity+(size?"&size="+encodeURIComponent(size):"");}
 function changePhoto(next:number){setPhoto((next+images.length)%images.length);}
 return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6"><div className="mx-auto max-w-6xl"><a href={"/shop/"+store.slug} className="text-sm font-bold text-emerald-700">← Back to shop</a>
  <div className="mt-6 grid gap-8 rounded-3xl bg-white p-4 shadow-sm sm:p-8 lg:grid-cols-2">
   <div><button type="button" onClick={()=>images.length&&setFullscreen(true)} className="block w-full overflow-hidden rounded-2xl bg-slate-100">{images[photo]?<img src={images[photo]} alt={product.name} className="aspect-square w-full object-contain"/>:<div className="grid aspect-square place-items-center text-slate-400">No product photo</div>}</button>
    {images.length>1&&<div className="mt-3 flex gap-3 overflow-x-auto">{images.map((image,index)=><button type="button" key={image} onClick={()=>setPhoto(index)} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${photo===index?"border-emerald-700":"border-transparent"}`}><img src={image} alt={product.name+" photo "+(index+1)} className="h-full w-full object-cover"/></button>)}</div>}
    {images.length>0&&<button type="button" onClick={()=>setFullscreen(true)} className="mt-3 text-sm font-semibold text-emerald-700">Open photo full screen</button>}
   </div>
   <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Product details</p><h1 className="mt-2 text-3xl font-black text-slate-900">{product.name}</h1><p className="mt-4 text-2xl font-black text-emerald-700">{money(Number(product.price))}</p>
    {product.description&&<div className="mt-6 whitespace-pre-wrap leading-7 text-slate-600">{product.description}</div>}
    <p className={`mt-5 text-sm font-semibold ${product.stock_quantity>0?"text-emerald-700":"text-rose-600"}`}>{product.stock_quantity>0?product.stock_quantity+" available":"Out of stock"}</p>
    {sizes.length>0&&<label className="mt-6 block text-sm font-bold text-slate-700">Select size <select required value={size} onChange={e=>setSize(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 font-normal"><option value="">Choose a size</option>{sizes.map(value=><option key={value} value={value}>{value}</option>)}</select></label>}
    <label className="mt-4 block text-sm font-bold text-slate-700">Quantity<input type="number" min="1" max={Math.min(30,product.stock_quantity)} value={quantity} onChange={e=>setQuantity(Math.max(1,Math.min(30,product.stock_quantity,Number(e.target.value)||1)))} className="mt-2 w-28 rounded-xl border border-slate-200 p-3 font-normal"/></label>
    <div className="mt-8 grid gap-3 sm:grid-cols-2"><button type="button" disabled={product.stock_quantity<=0} onClick={addToCart} className="rounded-xl border-2 border-emerald-700 py-3 font-bold text-emerald-800 disabled:opacity-40">Add to cart</button><button type="button" disabled={product.stock_quantity<=0||(sizes.length>0&&!size)} onClick={buyNow} className="rounded-xl bg-emerald-700 py-3 font-bold text-white disabled:opacity-40">Buy now</button></div>
   </div>
  </div>
 </div>
 {fullscreen&&<div role="dialog" aria-modal="true" aria-label="Product photo viewer" onClick={()=>setFullscreen(false)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"><button type="button" onClick={()=>setFullscreen(false)} aria-label="Close full screen photo" className="absolute right-5 top-5 z-10 rounded-full bg-white/15 px-4 py-2 text-2xl text-white">×</button>{images.length>1&&<button type="button" onClick={e=>{e.stopPropagation();changePhoto(photo-1)}} aria-label="Previous photo" className="absolute left-4 z-10 rounded-full bg-white/15 px-4 py-3 text-3xl text-white">‹</button>}<img src={images[photo]} alt={product.name} onClick={e=>e.stopPropagation()} className="max-h-full max-w-full object-contain"/>{images.length>1&&<button type="button" onClick={e=>{e.stopPropagation();changePhoto(photo+1)}} aria-label="Next photo" className="absolute right-4 z-10 rounded-full bg-white/15 px-4 py-3 text-3xl text-white">›</button>}<span className="absolute bottom-5 text-sm text-white">{photo+1} / {images.length}</span></div>}
 </main>;
}