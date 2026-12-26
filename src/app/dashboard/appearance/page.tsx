export const dynamic="force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {StoreBrandingForm} from "@/components/store-branding-form";
const ADMIN_STORE_OWNER_ID="e7b02a80-bfc1-4957-9e65-6b9a2fce1bbe";
const ADMIN_STORE_ID="43478420-75c1-46bd-b65d-1dc713251a3c";
const PREMIUM_TEMPLATES=["impact","clean-commerce","lifestyle","atelier"];
export default async function AppearancePage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:store}=await supabase.from("stores").select("id,name,logo_url,theme").eq("owner_id",user.id).maybeSingle();
 if(!store)redirect("/dashboard/setup");
 const isAdminStore=user.id===ADMIN_STORE_OWNER_ID&&store.id===ADMIN_STORE_ID;
 const {data:products}=await supabase.from("products").select("id,name,price,images").eq("store_id",store.id).eq("is_active",true).order("created_at",{ascending:false}).limit(3);
 const {data:templatePurchases}=await supabase.from("store_template_purchases").select("template_id").eq("store_id",store.id).eq("owner_id",user.id).eq("status","paid");
 const purchasedTemplates=isAdminStore?PREMIUM_TEMPLATES:(templatePurchases??[]).map(item=>item.template_id);
 const theme=store.theme as {template?:string;primaryColor?:string;accentColor?:string;backgroundColor?:string}|null;
 return <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
  <Link href="/dashboard" className="text-sm font-bold text-emerald-700">← Dashboard</Link>
  <p className="mt-5 text-xs sm:mt-7 sm:text-sm font-bold uppercase tracking-widest text-emerald-700">STORE DESIGN</p>
  <h1 className="mt-2 text-2xl font-black sm:text-3xl">Choose your store template</h1>
  <p className="mt-2 max-w-2xl text-sm leading-6 sm:leading-7 text-slate-500">Pick a professionally designed layout for your business, add your logo and colours, then manage your products. You can change your template later.</p>
  <StoreBrandingForm storeName={store.name} storeId={store.id} products={products??[]} purchasedTemplates={purchasedTemplates} initialTemplate={theme?.template??"electric"} initialLogo={store.logo_url} initialPrimaryColor={theme?.primaryColor} initialAccentColor={theme?.accentColor} initialBackgroundColor={theme?.backgroundColor} redirectTo="/dashboard/preview"/>
  <Link href="/dashboard/preview" className="mt-6 inline-block rounded-xl border border-emerald-700 px-5 py-3 text-sm font-bold text-emerald-700">Preview storefront</Link>
 </main>;
}
