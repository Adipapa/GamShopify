export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";
import {VerificationReviewQueue} from "@/components/verification-review-queue";
export default async function VerificationAdminPage(){
 const auth=await createClient();const {data:{user}}=await auth.auth.getUser();if(!user)redirect("/login");if(!user.email||!platformAdminEmails.includes(user.email.toLowerCase()))redirect("/dashboard");
 const db=createAdminClient();const {data:rows}=await db.from("store_verifications").select("id,store_id,owner_id,business_type,legal_business_name,registration_number,tin_number,document_paths,status,admin_notes,submitted_at,created_at").order("submitted_at",{ascending:false}).limit(300);
 const storeIds=[...new Set((rows??[]).map(r=>r.store_id))];
 const [{data:stores},{data:users}]=await Promise.all([storeIds.length?db.from("stores").select("id,name,slug,trusted_seller").in("id",storeIds):Promise.resolve({data:[]}),db.auth.admin.listUsers({page:1,perPage:1000})]);
 const emails=new Map((users?.users??[]).map(u=>[u.id,u.email||""]));const names=new Map((stores??[]).map(s=>[s.id,s]));
 const items=(rows??[]).map(r=>({...r,store_name:names.get(r.store_id)?.name||"Store",store_slug:names.get(r.store_id)?.slug||"",trusted_seller:names.get(r.store_id)?.trusted_seller===true,email:emails.get(r.owner_id)||"Unknown"}));
 return <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-10"><div className="mx-auto max-w-6xl"><Link href="/admin" className="text-sm font-bold text-blue-700">← Vendora Admin</Link><p className="mt-6 text-xs font-bold uppercase tracking-widest text-blue-700">Trust & safety</p><h1 className="mt-1 text-3xl font-black">Business verification</h1><p className="mt-2 text-sm text-slate-500">Review private documents and approve or reject business identity claims. Trusted Seller is awarded separately after checking at least 20 completed orders, 95% fulfilment, fewer than 5% cancellations, a 4.5+ rating and 60+ days of store history.</p><VerificationReviewQueue items={items}/></div></main>;
}
