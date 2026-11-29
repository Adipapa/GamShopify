export const dynamic = "force-dynamic";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";
export default async function AdminPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");
 if(!user.email||!platformAdminEmails.includes(user.email.toLowerCase()))redirect("/dashboard");
 const admin=createAdminClient();
 const [{count:merchants},{count:stores},{count:orders}]=await Promise.all([
  admin.from("merchants").select("*",{count:"exact",head:true}),
  admin.from("stores").select("*",{count:"exact",head:true}),
  admin.from("orders").select("*",{count:"exact",head:true})
 ]);
 return <main className="mx-auto max-w-6xl px-6 py-12"><p className="text-sm font-bold uppercase tracking-widest text-emerald-700">Platform control</p><h1 className="mt-2 text-3xl font-black">GamShopify Admin</h1><p className="mt-2 text-slate-500">Restricted to emails configured in PLATFORM_ADMIN_EMAILS.</p><div className="mt-8 grid gap-4 sm:grid-cols-3">{[{label:"Merchants",count:merchants},{label:"Stores",count:stores},{label:"Orders",count:orders}].map(x=><div key={x.label} className="rounded-2xl border bg-white p-6"><div className="text-sm text-slate-500">{x.label}</div><div className="mt-2 text-3xl font-black">{x.count??"—"}</div></div>)}</div></main>;
}