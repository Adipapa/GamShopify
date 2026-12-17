export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ReviewsManagement} from "@/components/reviews-management";
export default async function ReviewsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id").eq("owner_id",user.id).maybeSingle();
 const {data:rows}=store?await supabase.from("product_reviews").select("id,product_id,reviewer_name,rating,title,body,status,created_at").eq("store_id",store.id).order("created_at",{ascending:false}).limit(300):{data:[]};
 const ids=[...new Set((rows??[]).map(r=>r.product_id))];
 const {data:products}=ids.length?await supabase.from("products").select("id,name").in("id",ids):{data:[]};
 const names=new Map((products??[]).map(p=>[p.id,p.name]));
 const reviews=(rows??[]).map(r=>({...r,product_name:names.get(r.product_id)??"Product"}));
 return <main className="min-h-screen bg-[#f6f8fc] px-4 py-6 text-slate-900 sm:px-6 sm:py-9"><div className="mx-auto max-w-5xl"><Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link><div className="mt-5"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">CUSTOMER FEEDBACK</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Reviews & ratings</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Review feedback from completed, verified orders. Approve genuine reviews before they appear on your storefront.</p></div>{store?<ReviewsManagement reviews={reviews}/>:<p className="mt-6 rounded-xl bg-amber-50 p-4">Set up your store to manage reviews.</p>}</div></main>;
}
