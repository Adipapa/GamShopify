export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {OrderSettingsForm} from "@/components/order-settings-form";

export default async function OrderSettingsPage(){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data:store}=await db.from("stores").select("id,accepting_orders,delivery_enabled,pickup_enabled").eq("owner_id",user.id).maybeSingle();
 if(!store)redirect("/dashboard/setup");
 return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
  <Link href="/dashboard" className="text-sm font-bold text-emerald-700">← Dashboard</Link>
  <h1 className="mt-6 text-3xl font-black">Order settings</h1>
  <p className="mt-3 leading-7 text-slate-600">Control whether customers can place new orders and which fulfilment methods are available. You can still update each order's status from the Orders page.</p>
  <OrderSettingsForm storeId={store.id} initial={{accepting_orders:store.accepting_orders??true,delivery_enabled:store.delivery_enabled??true,pickup_enabled:store.pickup_enabled??true}}/>
  <Link href="/dashboard/settings/delivery" className="mt-7 inline-flex rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700">Manage delivery areas and charges →</Link>
 </main>;
}
