export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {MerchantComplaints} from "@/components/merchant-complaints";
export default async function MerchantComplaintsPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/login");
 const db=createAdminClient();
 const {data:complaints,error}=await db.from("order_complaints").select("id,order_number,customer_name,customer_phone,category,description,status,admin_resolution,created_at,updated_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(100);
 return <main className="min-h-screen bg-[#f6f8fc] px-4 py-6 text-slate-900 sm:px-6 sm:py-9"><div className="mx-auto max-w-5xl">
 <Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link>
 <div className="mt-5"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">CUSTOMER CARE</p><h1 className="mt-1 text-3xl font-black tracking-tight">Complaints & disputes</h1><p className="mt-2 text-sm text-slate-500">Review customer concerns and send a response. Vendora administrators handle the final case decision.</p></div>
 {error?<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">Complaints could not be loaded. Please refresh or contact support.</p>:<MerchantComplaints initialComplaints={complaints??[]}/>}
 </div></main>;
}
