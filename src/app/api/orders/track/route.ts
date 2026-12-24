import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({orderNumber:z.string().trim().min(5).max(40),token:z.string().regex(/^[a-f0-9]{64}$/i)});
export async function GET(request:Request){
 const {searchParams}=new URL(request.url);const parsed=schema.safeParse({orderNumber:searchParams.get("orderNumber"),token:searchParams.get("token")});
 if(!parsed.success)return NextResponse.json({error:"This tracking link is invalid."},{status:400});
 const db=createAdminClient();
 const {data:order,error}=await db.from("orders").select("id,order_number,customer_name,status,payment_status,fulfillment_method,subtotal,delivery_fee,online_transaction_fee,commission_payer,total,currency,created_at,store_id").eq("order_number",parsed.data.orderNumber).eq("tracking_token",parsed.data.token).maybeSingle();
 if(error||!order)return NextResponse.json({error:"Order not found. Check your tracking link."},{status:404});
 const {data:items}=await db.from("order_items").select("product_id,product_name,quantity,unit_price,line_total").eq("order_id",order.id);
 const {data:store}=await db.from("stores").select("name,slug,logo_url,theme").eq("id",order.store_id).maybeSingle();
 const {data:complaint}=await db.from("order_complaints").select("id,category,status,admin_resolution,created_at,updated_at").eq("order_id",order.id).maybeSingle();
 const {data:complaintMessages}=complaint?await db.from("complaint_messages").select("id,sender_role,body,created_at").eq("complaint_id",complaint.id).in("sender_role",["merchant","admin"]).order("created_at",{ascending:true}):{data:[]};
 return NextResponse.json({order:{...order,items:items??[]},store,complaint:complaint?{...complaint,messages:complaintMessages??[]}:null});
}