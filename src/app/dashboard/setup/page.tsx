export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StoreSetupForm } from "@/components/store-setup-form";
export default async function SetupPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,slug,description").eq("owner_id",user.id).maybeSingle();
 return <main className="mx-auto max-w-2xl px-6 py-12"><Link href="/dashboard" className="text-sm font-bold text-emerald-700">← Dashboard</Link><h1 className="mt-7 text-3xl font-black">Set up your shop</h1><p className="mt-3 leading-7 text-slate-600">Start with a name and a short description. You can change these later.</p><StoreSetupForm initial={store}/></main>;
}