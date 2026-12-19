export const dynamic = "force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {DeliveryZonesManager} from "@/components/delivery-zones-manager";
export default async function DeliverySettings(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");const {data:store}=await supabase.from("stores").select("id").eq("owner_id",user.id).maybeSingle();const {data:zones}=store?await supabase.from("delivery_zones").select("id,name,charge,is_active").eq("store_id",store.id).eq("owner_id",user.id).order("name"):{data:[]};return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10"><Link href="/dashboard" className="text-sm font-bold text-emerald-700">← Dashboard</Link><h1 className="mt-6 text-3xl font-black">Delivery and pickup</h1><p className="mt-3 max-w-2xl leading-7 text-slate-600">Manage delivery areas, set charges and temporarily disable areas you cannot serve. Customers will only be offered active delivery areas once checkout is connected to this configuration.</p><DeliveryZonesManager initialZones={zones??[]}/></main>}
