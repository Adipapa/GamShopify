export const dynamic = "force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ProductCatalogue} from "@/components/product-catalogue";
export default async function ProductsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,currency").eq("owner_id",user.id).maybeSingle();
 const {data:products}=store?await supabase.from("products").select("id,name,description,price,stock_quantity,is_active,images,attributes").eq("store_id",store.id).order("created_at",{ascending:false}):{data:[]};
 return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
  <Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link>
  <div className="mt-4 flex items-end justify-between gap-3 sm:mt-6"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">STORE MANAGEMENT</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Products</h1><p className="mt-2 max-w-xl text-sm text-slate-500">Add products, update prices and stock, and manage your catalogue.</p></div><span className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">{products?.length??0} items</span></div>
  {store?<ProductCatalogue storeId={store.id} currency={store.currency??"GMD"} products={products??[]}/>:<p className="mt-8 rounded-xl bg-amber-50 p-4">Finish setting up your store first.</p>}
 </main>;
}
