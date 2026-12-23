export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {SocialLinksForm} from "@/components/social-links-form";

export default async function SocialSettingsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,social_links").eq("owner_id",user.id).maybeSingle();if(!store)redirect("/dashboard/setup");
 const socialLinks=store.social_links&&typeof store.social_links==="object"&&!Array.isArray(store.social_links)?store.social_links as Record<string,string>:{};
 return <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
  <Link href="/dashboard/settings" className="text-sm font-bold text-blue-700">← All settings</Link>
  <p className="mt-7 text-xs font-black uppercase tracking-widest text-blue-700">Store presence</p>
  <h1 className="mt-2 text-3xl font-black">Social media and website links</h1>
  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Add your business profiles so customers can find and contact your store outside Vendora. Use complete https:// links.</p>
  <SocialLinksForm initial={socialLinks}/>
 </main>;
}
