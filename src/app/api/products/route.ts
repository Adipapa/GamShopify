import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

const schema=z.object({storeId:z.string().uuid(),name:z.string().trim().min(1).max(120),price:z.number().finite().min(0).max(999999999),stockQuantity:z.number().int().min(0).max(10000000)});
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const input=schema.safeParse(await request.json().catch(()=>null));if(!input.success)return NextResponse.json({error:"Check the product name, price and stock."},{status:400});
 const {storeId,name,price,stockQuantity}=input.data;
 const {data:store}=await supabase.from("stores").select("id").eq("id",storeId).eq("owner_id",user.id).maybeSingle();if(!store)return NextResponse.json({error:"Store not found"},{status:404});
 const base=slugify(name)||"product";const slug=`${base}-${crypto.randomUUID().slice(0,6)}`;
 const {error}=await supabase.from("products").insert({owner_id:user.id,store_id:storeId,name,slug,price,stock_quantity:stockQuantity});
 if(error)return NextResponse.json({error:"Could not save product."},{status:500});
 return NextResponse.json({ok:true},{status:201});
}