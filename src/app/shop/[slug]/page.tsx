export const dynamic = "force-dynamic";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {Storefront} from "@/components/storefront";
export default async function PublicStore({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;const supabase=await createClient();
 const {data:store}=await supabase.from("stores").select("id,owner_id,name,slug,description,category,contact_phone,delivery_enabled,pickup_enabled,business_address,currency,theme,content,logo_url").eq("slug",slug).eq("status","published").maybeSingle();
 if(!store)notFound();
 const {data:{user}}=await supabase.auth.getUser();
 const isOwner=user?.id===store.owner_id;
 const {data:products}=await supabase.from("products").select("id,name,slug,description,price,images,stock_quantity,attributes").eq("store_id",store.id).eq("is_active",true).order("created_at",{ascending:false});
 return <Storefront store={store} products={products??[]} isOwner={isOwner}/>;
}