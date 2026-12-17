export const dynamic="force-dynamic";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ProductDetail} from "@/components/product-detail";
import {ProductReviews} from "@/components/product-reviews";
export default async function ProductPage({params}:{params:Promise<{slug:string;productSlug:string}>}){
 const {slug,productSlug}=await params;const supabase=await createClient();
 const {data:store}=await supabase.from("stores").select("id,name,slug,currency,theme").eq("slug",slug).eq("status","published").maybeSingle();if(!store)notFound();
 const {data:product}=await supabase.from("products").select("id,name,description,price,images,stock_quantity,attributes").eq("store_id",store.id).eq("slug",productSlug).eq("is_active",true).maybeSingle();if(!product)notFound();
 const {data:relatedProducts}=await supabase.from("products").select("id,slug,name,price,images,stock_quantity").eq("store_id",store.id).eq("is_active",true).neq("id",product.id).order("created_at",{ascending:false}).limit(4);
 const {data:reviews}=await supabase.from("product_reviews").select("id,reviewer_name,rating,title,body,created_at").eq("product_id",product.id).eq("status","approved").order("created_at",{ascending:false}).limit(50);
 return <><ProductDetail store={store} product={product} relatedProducts={relatedProducts??[]}/><div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6"><ProductReviews reviews={reviews??[]}/></div></>;
}