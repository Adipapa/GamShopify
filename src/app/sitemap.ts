export const dynamic = "force-dynamic";
import type { MetadataRoute } from "next";
import {createClient} from "@/lib/supabase/server";

const rootDomain=process.env.NEXT_PUBLIC_ROOT_DOMAIN||"loquacious-jalebi-c4b90c.netlify.app";
const base="https://"+rootDomain;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const db=await createClient();
  const {data:stores}=await db.from("stores").select("id,slug,updated_at").eq("status","published").limit(5000);
  const entries:MetadataRoute.Sitemap=[];
  for(const store of stores??[]){
    const storeUrl=base+"/shop/"+store.slug;
    entries.push({url:storeUrl,lastModified:store.updated_at?new Date(store.updated_at):new Date(),changeFrequency:"daily",priority:0.8});
    const {data:products}=await db.from("products").select("slug,updated_at").eq("store_id",store.id).eq("is_active",true).limit(5000);
    for(const product of products??[])entries.push({url:storeUrl+"/"+product.slug,lastModified:product.updated_at?new Date(product.updated_at):new Date(),changeFrequency:"weekly",priority:0.7});
  }
  return entries;
}