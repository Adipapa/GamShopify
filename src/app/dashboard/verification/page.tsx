export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {VerificationForm} from "@/components/verification-form";
export default async function VerificationPage(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await db.from("stores").select("id,name").eq("owner_id",user.id).maybeSingle();if(!store)redirect("/dashboard/setup");
 const {data:record}=await db.from("store_verifications").select("id,business_type,legal_business_name,registration_number,tin_number,document_paths,status,admin_notes,submitted_at").eq("store_id",store.id).maybeSingle();
 return <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 sm:py-10"><div className="mx-auto max-w-3xl"><Link href="/dashboard" className="text-sm font-bold text-blue-700">← Merchant dashboard</Link><p className="mt-6 text-xs font-bold uppercase tracking-widest text-blue-700">Trust centre</p><h1 className="mt-1 text-3xl font-black">Business verification</h1><p className="mt-2 text-sm leading-6 text-slate-500">Submit official documents so Vendora can verify your business identity. Approval adds the Verified Business badge to your public store.</p><VerificationForm storeId={store.id} initial={record}/></div></main>;
}
