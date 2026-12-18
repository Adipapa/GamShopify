export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {Storefront} from "@/components/storefront";

const rootDomain=process.env.NEXT_PUBLIC_ROOT_DOMAIN||"earnest-sherbet-5479e1.netlify.app";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params;
  const db=await createClient();
  const {data:store}=await db.from("stores").select("name,slug,description,category,logo_url,content").eq("slug",slug).eq("status","published").maybeSingle();
  if(!store)return {title:"Store not found"};
  const content=(store.content&&typeof store.content==="object"?store.content:{}) as {heroImage?:string};
  const description=(store.description||"Shop products from "+store.name+" on Vendora.").slice(0,300);
  const url="https://"+rootDomain+"/shop/"+store.slug;
  const {data:featuredProduct}=await db.from("products").select("images").eq("store_id",store.id).eq("is_active",true).order("created_at",{ascending:false}).limit(1).maybeSingle();
  const image=content.heroImage||featuredProduct?.images?.[0]||store.logo_url;
  return {
    title:store.name,
    description,
    alternates:{canonical:url},
    openGraph:{type:"website",siteName:"Vendora",title:store.name,description,url,images:image?[{url:image,alt:store.name+" storefront"}]:[]},
    twitter:{card:image?"summary_large_image":"summary",title:store.name,description,images:image?[image]:[]}
  };
}
export default async function PublicStore({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;const supabase=await createClient();
 const {data:store}=await supabase.from("stores").select("id,owner_id,name,slug,description,category,contact_email,contact_phone,delivery_enabled,pickup_enabled,business_address,return_policy,terms,currency,theme,content,logo_url,verified_business,created_at").eq("slug",slug).eq("status","published").maybeSingle();
 if(!store)notFound();
 const {data:{user}}=await supabase.auth.getUser();
 const isOwner=user?.id===store.owner_id;
 const {data:products}=await supabase.from("products").select("id,name,slug,description,price,images,stock_quantity,attributes").eq("store_id",store.id).eq("is_active",true).order("created_at",{ascending:false});
 const productIds=(products??[]).map(product=>product.id);
 const {data:reviews}=productIds.length?await supabase.from("product_reviews").select("product_id,rating").eq("store_id",store.id).eq("status","approved").in("product_id",productIds).limit(5000):{data:[]};
 const ratingTotals=new Map<string,{sum:number;count:number}>();
 for(const review of reviews??[]){const current=ratingTotals.get(review.product_id)??{sum:0,count:0};current.sum+=review.rating;current.count+=1;ratingTotals.set(review.product_id,current);}
 const productRatings=Object.fromEntries([...ratingTotals.entries()].map(([id,value])=>[id,{average:value.sum/value.count,count:value.count}]));
 const admin=createAdminClient();
 const [{data:orders},{data:approvedReviews}]=await Promise.all([admin.from("orders").select("status").eq("store_id",store.id).limit(5000),admin.from("product_reviews").select("rating").eq("store_id",store.id).eq("status","approved").limit(5000)]);
 const completed=(orders??[]).filter(o=>o.status==="completed").length;
 const eligible=(orders??[]).filter(o=>o.status!=="cancelled").length;
 const cancelled=(orders??[]).filter(o=>o.status==="cancelled").length;
 const averageRating=(approvedReviews??[]).length?(approvedReviews??[]).reduce((sum,r)=>sum+Number(r.rating||0),0)/(approvedReviews??[]).length:0;
 const accountAgeDays=(Date.now()-new Date(store.created_at).getTime())/86400000;
 const trustedSeller=store.verified_business===true&&accountAgeDays>=60&&completed>=20&&eligible>0&&completed/eligible>=0.95&&(orders??[]).length>0&&cancelled/(orders??[]).length<0.05&&averageRating>=4.5;
 return <Storefront store={store} products={products??[]} productRatings={productRatings} isOwner={isOwner} trustedSeller={trustedSeller===true}/>;
}