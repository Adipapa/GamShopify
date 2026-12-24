import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {enforceRateLimit,rateLimitHeaders} from "@/lib/rate-limit";
const schema=z.object({orderNumber:z.string().trim().min(5).max(40),token:z.string().regex(/^[a-f0-9]{64}$/i),productId:z.string().uuid(),rating:z.number().int().min(1).max(5),title:z.string().trim().max(100).default(""),body:z.string().trim().min(10).max(1500)});
export async function POST(request:Request){
 const limit=await enforceRateLimit(request,"public-review",12,3600);
 if(limit.unavailable)return NextResponse.json({error:"Review submission is temporarily unavailable."},{status:503,headers:rateLimitHeaders(limit)});
 if(!limit.allowed)return NextResponse.json({error:"Too many review submissions. Please try again later."},{status:429,headers:rateLimitHeaders(limit)});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Choose a rating and write at least 10 characters about your experience."},{status:400});
 const input=parsed.data;const db=createAdminClient();
 const {data:order}=await db.from("orders").select("id,store_id,customer_name,status").eq("order_number",input.orderNumber).eq("tracking_token",input.token).maybeSingle();
 if(!order)return NextResponse.json({error:"This order verification link is invalid."},{status:404});
 if(order.status!=="completed")return NextResponse.json({error:"You can review products after the order is marked completed."},{status:403});
 const {data:item}=await db.from("order_items").select("product_id").eq("order_id",order.id).eq("product_id",input.productId).maybeSingle();
 if(!item)return NextResponse.json({error:"This product is not part of the verified order."},{status:403});
 const {data:existing}=await db.from("product_reviews").select("id").eq("order_id",order.id).eq("product_id",input.productId).maybeSingle();
 if(existing)return NextResponse.json({error:"You have already submitted a review for this product."},{status:409});
 const {error}=await db.from("product_reviews").insert({store_id:order.store_id,product_id:input.productId,order_id:order.id,reviewer_name:order.customer_name,rating:input.rating,title:input.title,body:input.body,status:"pending"});
 if(error){if(error.code==="23505")return NextResponse.json({error:"You have already submitted a review for this product."},{status:409});console.error("[reviews] submit failed",error);return NextResponse.json({error:"Could not submit your review. Please try again."},{status:500});}
 return NextResponse.json({ok:true,message:"Thank you. Your verified review has been sent to the store for approval."},{status:201});
}
