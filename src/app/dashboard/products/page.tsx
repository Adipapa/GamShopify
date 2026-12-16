export const dynamic = "force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {formatMoney} from "@/lib/utils";
import {ProductForm} from "@/components/product-form";
import {ProductImportForm} from "@/components/product-import-form";
import {ProductDeleteButton} from "@/components/product-delete-button";
import {Plus,Package} from "lucide-react";

export default async function ProductsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,currency").eq("owner_id",user.id).maybeSingle();
 const {data:products}=store?await supabase.from("products").select("id,name,description,price,stock_quantity,is_active,images,attributes").eq("store_id",store.id).order("created_at",{ascending:false}):{data:[]};
 return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
  <Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link>
  <div className="mt-4 flex items-end justify-between gap-3 sm:mt-6"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">STORE MANAGEMENT</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Products</h1><p className="mt-2 max-w-xl text-sm text-slate-500">Add products, update prices and stock, and manage your catalogue.</p></div><span className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">{products?.length??0} items</span></div>
  {store?<><details className="group mt-6 overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-sm" open={false}><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 bg-blue-700 px-4 py-4 text-sm font-bold text-white sm:px-5"><span className="flex items-center gap-2"><Plus size={18}/> Add a product</span><span className="text-lg transition group-open:rotate-45">+</span></summary><div className="p-3 sm:p-5"><ProductForm storeId={store.id}/></div></details><details className="mt-3 rounded-2xl border border-slate-200 bg-white"><summary className="cursor-pointer px-4 py-4 text-sm font-bold text-slate-700">Import products from a file</summary><div className="p-3 sm:p-5"><ProductImportForm storeId={store.id}/></div></details></>:<p className="mt-8 rounded-xl bg-amber-50 p-4">Finish setting up your store first.</p>}
  <div className="mb-3 mt-7 flex items-center gap-2"><Package size={18} className="text-slate-500"/><h2 className="text-lg font-black">Your catalogue</h2></div>
  <div className="space-y-3">{products?.length?products.map(product=><article key={product.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
   <div className="flex items-start gap-3 p-3 sm:items-center sm:p-4"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-20 sm:w-20">{Array.isArray(product.images)&&product.images.length>0?<img src={product.images[0]} alt={product.name} className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-[10px] text-slate-400">No photo</div>}</div><div className="min-w-0 flex-1"><h3 className="line-clamp-2 text-sm font-bold sm:text-base">{product.name}</h3><p className="mt-1 text-sm font-black text-slate-900">{formatMoney(Number(product.price),store?.currency??"GMD")}</p><div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500"><span>{product.stock_quantity} in stock</span><span>·</span><span>{product.is_active?"Visible":"Hidden"}</span><span>·</span><span>{Array.isArray(product.images)?product.images.length:0} photos</span></div></div><div className="shrink-0"><ProductDeleteButton productId={product.id} productName={product.name}/></div></div>
   <details className="border-t border-slate-100"><summary className="min-h-12 cursor-pointer px-4 py-3 text-sm font-bold text-blue-700">Edit product details</summary><div className="bg-slate-50/70 p-3 sm:p-4"><ProductForm storeId={store!.id} product={product}/></div></details>
  </article>):<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Your catalogue is empty. Add your first product above.</div>}</div>
  <div className="mt-7 rounded-2xl bg-slate-950 p-4 text-white sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5"><div><h2 className="font-bold">Ready to check your storefront?</h2><p className="mt-1 text-sm text-slate-300">Preview your products before publishing.</p></div><Link href="/dashboard/preview" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-500 px-5 py-3 text-sm font-bold text-white sm:mt-0 sm:w-auto">Preview storefront</Link></div>
 </main>;
}
