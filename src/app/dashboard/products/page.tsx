export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";
import { ProductCreateForm } from "@/components/product-create-form";
import { ProductImportForm } from "@/components/product-import-form";

export default async function ProductsPage() {
  const supabase = await createClient();
  const {data:{user}} = await supabase.auth.getUser();
  if(!user) redirect("/login");
  const {data:store} = await supabase.from("stores").select("id,currency").eq("owner_id",user.id).maybeSingle();
  const {data:products} = store ? await supabase.from("products").select("id,name,price,stock_quantity,is_active,images").eq("store_id",store.id).order("created_at",{ascending:false}) : {data:[]};
  return <main className="mx-auto max-w-5xl px-6 py-10"><Link href="/dashboard" className="text-sm font-bold text-emerald-700">← Dashboard</Link><div className="mt-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-black">Products</h1><p className="mt-2 text-slate-500">Manage the items in your online shop.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold">{products?.length ?? 0} products</span></div>{store?<><ProductCreateForm storeId={store.id}/><ProductImportForm storeId={store.id}/></>:<p className="mt-8 rounded-xl bg-amber-50 p-4">Finish setting up your store first.</p>}<div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">{products?.length?products.map(p=><div key={p.id} className="flex items-center justify-between gap-4 border-b border-slate-100 p-4 last:border-0"><div className="flex min-w-0 items-center gap-3">{Array.isArray(p.images)&&p.images.length>0?<div className="flex shrink-0 -space-x-3">{p.images.slice(0,3).map((image:string,index:number)=><img key={image} src={image} alt="" className="h-12 w-12 rounded-lg border-2 border-white bg-slate-100 object-cover"/>)}</div>:<div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400">Photo</div>}<div className="min-w-0"><div className="truncate font-bold">{p.name}</div><div className="mt-1 text-xs text-slate-500">{p.stock_quantity} in stock · {p.is_active?"Active":"Hidden"} · {Array.isArray(p.images)?p.images.length:0} photos</div></div></div><div className="shrink-0 font-bold">{formatMoney(Number(p.price),store?.currency ?? "GMD")}</div></div>):<div className="p-10 text-center"><div className="font-bold">Your catalogue is empty</div><p className="mt-2 text-sm text-slate-500">Add your first product using the form above.</p></div>}</div></main>;
}