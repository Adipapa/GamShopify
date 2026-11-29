export const dynamic = "force-dynamic";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StorePreviewEditor } from "@/components/store-preview-editor";

export default async function StorePreviewPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: store } = await supabase.from("stores").select("id,name,slug,description,currency,theme,content,logo_url").eq("owner_id", user.id).maybeSingle();
  if (!store) redirect("/dashboard/setup");
  const { data: products } = await supabase.from("products").select("id,name,description,price,images,stock_quantity").eq("store_id", store.id).eq("is_active", true).order("created_at", { ascending: false });
  return <main className="min-h-screen bg-slate-50"><header className="border-b border-slate-200 bg-white px-6 py-4"><div className="mx-auto flex max-w-7xl items-center justify-between"><Link href="/dashboard" className="font-bold text-emerald-700">← Dashboard</Link><span className="text-sm font-semibold">Store preview & editor</span></div></header><div className="mx-auto max-w-7xl px-6 py-8"><h1 className="text-3xl font-black">Preview your webshop</h1><p className="mt-2 max-w-2xl text-slate-600">Click the header, hero, product collection or footer in the preview to choose what to edit. Changes appear immediately in the preview; save when ready.</p><StorePreviewEditor initialStore={store} products={products ?? []}/></div></main>;
}
