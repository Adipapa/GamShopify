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
 const productIds=(products??[]).map(product=>product.id);
 const {data:reviews}=productIds.length?await supabase.from("product_reviews").select("product_id,rating").eq("store_id",store.id).eq("status","approved").in("product_id",productIds).limit(5000):{data:[]};
 const ratingTotals=new Map<string,{sum:number;count:number}>();
 for(const review of reviews??[]){const current=ratingTotals.get(review.product_id)??{sum:0,count:0};current.sum+=review.rating;current.count+=1;ratingTotals.set(review.product_id,current);}
 const productRatings=Object.fromEntries([...ratingTotals.entries()].map(([id,value])=>[id,{average:value.sum/value.count,count:value.count}]));
 return <Storefront store={store} products={products??[]} productRatings={productRatings} isOwner={isOwner}/>;
}