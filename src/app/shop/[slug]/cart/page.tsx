export const dynamic="force-dynamic";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {CartPage} from "@/components/cart-page";
export default async function ShopCart({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const supabase=await createClient();
 const {data:store}=await supabase.from("stores").select("id,name,slug,currency,theme").eq("slug",slug).eq("status","published").maybeSingle();
 if(!store)notFound();
 const {data:products}=await supabase.from("products").select("id,name,slug,price,images,stock_quantity,attributes").eq("store_id",store.id).eq("is_active",true);
 return <CartPage store={store} products={products??[]}/>;
}
