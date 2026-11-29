export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorePromptForm } from "@/components/store-prompt-form";

export default async function AIStudioPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,slug,content").eq("owner_id", user.id).maybeSingle();
  return <main className="min-h-screen"><header className="border-b bg-white px-6 py-4"><div className="mx-auto flex max-w-5xl justify-between"><Link href="/dashboard" className="font-black">← Dashboard</Link><span className="text-sm text-slate-500">AI Store Studio</span></div></header><div className="mx-auto max-w-3xl px-6 py-12"><p className="text-sm font-bold uppercase tracking-widest text-emerald-700">Your store, your way</p><h1 className="mt-3 text-4xl font-black">{store?.content?"Update your existing site.":"Build your webshop."}</h1><p className="mt-4 leading-7 text-slate-600">{store?.content?"Describe the changes you want to make to your existing storefront. AI creates an editable draft. Review it before applying; applying the draft updates your storefront.":"Tell us what you sell, who you sell to and the look you want. AI creates your first store draft. It will not publish anything without your approval."}</p>{store ? <StorePromptForm storeId={store.id} isExisting={Boolean(store.content)}/> : <div className="mt-8 rounded-2xl bg-amber-50 p-5 text-amber-900">Create your store profile first. <Link className="font-bold underline" href="/dashboard/setup">Continue setup</Link></div>}<Link href="/dashboard/appearance" className="mt-6 inline-block text-sm font-bold text-emerald-700 underline">Choose a template and upload your logo</Link><p className="mt-8 text-xs leading-5 text-slate-500">AI-generated content is a starting point. Review business details, product information, imagery and claims before publishing.</p></div></main>;
}