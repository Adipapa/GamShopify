import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {enforceRateLimit,rateLimitHeaders} from "@/lib/rate-limit";

const schema=z.object({
 orderNumber:z.string().trim().min(5).max(40),
 token:z.string().regex(/^[a-f0-9]{64}$/i),
 category:z.enum(["not_received","wrong_item","damaged_item","quality_issue","refund_request","seller_conduct","payment_issue","other"]),
 description:z.string().trim().min(20).max(2000)
});
export async function POST(request:Request){
 const limit=await enforceRateLimit(request,"public-complaint",5,3600);
 if(limit.unavailable)return NextResponse.json({error:"Complaint submission is temporarily unavailable."},{status:503,headers:rateLimitHeaders(limit)});
 if(!limit.allowed)return NextResponse.json({error:"Too many complaint submissions. Please try again later."},{status:429,headers:rateLimitHeaders(limit)});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Please provide a complaint category and at least 20 characters of detail."},{status:400});
 const db=createAdminClient();
 const {data:order,error}=await db.from("orders").select("id,order_number,customer_name,customer_phone,store_id,owner_id").eq("order_number",parsed.data.orderNumber).eq("tracking_token",parsed.data.token).maybeSingle();
 if(error||!order)return NextResponse.json({error:"Order not found. Check your private tracking link."},{status:404});
 const {data:existing}=await db.from("order_complaints").select("id").eq("order_id",order.id).maybeSingle();
 if(existing)return NextResponse.json({error:"A complaint has already been submitted for this order. Use the tracking page to check its progress."},{status:409});
 const {data:complaint,error:insertError}=await db.from("order_complaints").insert({
  order_id:order.id,store_id:order.store_id,owner_id:order.owner_id,order_number:order.order_number,
  customer_name:order.customer_name,customer_phone:order.customer_phone,
  category:parsed.data.category,description:parsed.data.description
 }).select("id,status,created_at").single();
 if(insertError)return NextResponse.json({error:"Could not submit complaint. Please try again."},{status:500});
 await db.from("audit_logs").insert({store_id:order.store_id,action:"customer.complaint.submitted",target_type:"order_complaint",target_id:complaint.id,details:{order_number:order.order_number,category:parsed.data.category}});
 await db.from("merchant_notifications").insert({owner_id:order.owner_id,store_id:order.store_id,order_id:order.id,title:"Customer complaint received",body:"A customer submitted a complaint for order "+order.order_number+".",href:"/dashboard/orders"});
 return NextResponse.json({ok:true,complaint},{status:201});
}
