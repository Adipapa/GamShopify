export const dynamic = "force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {formatMoney} from "@/lib/utils";
import {ProductForm} from "@/components/product-form";
import {ProductImportForm} from "@/components/product-import-form";
import {ProductDeleteButton} from "@/components/product-delete-button";
export default async function ProductsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,currency").eq("owner_id",user.id).maybeSingle();
 const {data:products}=store?await supabase.from("products").select("id,name,description,price,stock_quantity,is_active,images,attributes").eq("store_id",store.id).order("created_at",{ascending:false}):{data:[]};
 return <main className="mx-auto max-w-5xl px-6 py-10">
  <a href="/dashboard" className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50">← Back to Dashboard</a>
  <div className="mt-6"><p className="text-sm font-bold uppercase tracking-widest text-emerald-700">STORE MANAGEMENT · PRODUCTS</p><h1 className="mt-2 text-3xl font-black">Manage products</h1><p className="mt-2 text-slate-500">Add new products, update prices and stock, edit photos, or remove items from your catalogue.</p></div>
  {store?<><section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 text-lg font-black">Add a product</h2><ProductForm storeId={store.id}/></section><ProductImportForm storeId={store.id}/></>:<p className="mt-8 rounded-xl bg-amber-50 p-4">Finish setting up your store first.</p>}
  <div className="mt-8 flex items-center justify-between"><h2 className="text-xl font-black">Your product catalogue</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold">{products?.length??0} products</span></div>
  <div className="mt-4 space-y-4">{products?.length?products.map(product=><article key={product.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
   <div className="flex flex-wrap items-center justify-between gap-4 p-4"><div className="flex min-w-0 items-center gap-3">{Array.isArray(product.images)&&product.images.length>0?<div className="flex shrink-0 -space-x-3">{product.images.slice(0,3).map((image:string,index:number)=><img key={image} src={image} alt="" className="h-12 w-12 rounded-lg border-2 border-white object-cover"/>)}</div>:<div className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400">Photo</div>}<div className="min-w-0"><h3 className="truncate font-bold">{product.name}</h3><p className="mt-1 text-xs text-slate-500">{typeof (product.attributes as {category?:unknown}|null)?.category==="string" && (product.attributes as {category:string}).category ? (product.attributes as {category:string}).category+" · " : ""}{product.stock_quantity} in stock · {product.is_active?"Active":"Hidden"} · {Array.isArray(product.images)?product.images.length:0} photos</p></div></div><div className="flex items-center gap-3"><div className="font-bold">{formatMoney(Number(product.price),store?.currency??"GMD")}</div><ProductDeleteButton productId={product.id} productName={product.name}/></div></div>
   <details className="border-t border-slate-100"><summary className="cursor-pointer px-4 py-3 text-sm font-bold text-emerald-700">Edit product</summary><div className="p-4"><ProductForm storeId={store!.id} product={product}/></div></details>
  </article>):<div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">Your catalogue is empty. Add your first product above.</div>}</div>
  <div className="mt-8 flex flex-wrap justify-between gap-3 rounded-2xl bg-slate-950 p-5 text-white"><div><h2 className="font-bold">Ready to check your storefront?</h2><p className="mt-1 text-sm text-slate-300">Preview your products and publish when you are ready.</p></div><Link href="/dashboard/preview" className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950">Preview storefront</Link></div>
 </main>;
}
