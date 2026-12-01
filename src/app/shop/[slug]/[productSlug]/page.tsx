export const dynamic="force-dynamic";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ProductDetail} from "@/components/product-detail";
export default async function ProductPage({params}:{params:Promise<{slug:string;productSlug:string}>}){
 const {slug,productSlug}=await params;const supabase=await createClient();
 const {data:store}=await supabase.from("stores").select("id,name,slug,currency,theme").eq("slug",slug).eq("status","published").maybeSingle();if(!store)notFound();
 const {data:product}=await supabase.from("products").select("id,name,description,price,images,stock_quantity,attributes").eq("store_id",store.id).eq("slug",productSlug).eq("is_active",true).maybeSingle();if(!product)notFound();
 return <ProductDetail store={store} product={product}/>;
}