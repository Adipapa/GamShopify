export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {InventoryManagement} from "@/components/inventory-management";
export default async function InventoryPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id").eq("owner_id",user.id).maybeSingle();if(!store)redirect("/dashboard/setup");
 const {data:products}=await supabase.from("products").select("id,name,stock_quantity,is_active,attributes").eq("store_id",store.id).order("name");
 return <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
  <Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link>
  <div className="mt-4 sm:mt-6"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">STORE MANAGEMENT</p><h1 className="mt-1 text-2xl font-black sm:text-3xl">Inventory</h1><p className="mt-2 max-w-xl text-sm text-slate-500">Monitor available quantities, update product stock and manage each size and colour separately.</p></div>
  <InventoryManagement products={products??[]}/>
 </main>;
}
