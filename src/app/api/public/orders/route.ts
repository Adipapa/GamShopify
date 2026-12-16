import {NextResponse} from "next/server";
import {randomBytes} from "node:crypto";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({storeId:z.string().uuid(),customerName:z.string().trim().min(2).max(100),customerPhone:z.string().trim().min(6).max(30),address:z.string().max(500).optional().default(""),fulfillmentMethod:z.enum(["delivery","pickup"]),items:z.array(z.object({productId:z.string().uuid(),quantity:z.number().int().min(1).max(30),size:z.string().trim().min(1).max(40).optional(),color:z.string().trim().min(1).max(40).optional()})).min(1).max(30)});
export async function POST(request:Request){
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Check your contact details and order."},{status:400});
 try{
  const input=parsed.data;if(input.fulfillmentMethod==="delivery"&&!input.address.trim())return NextResponse.json({error:"Enter your delivery address."},{status:400});
  const itemKeys=input.items.map(item=>item.productId+":"+(item.size??""));
  if(new Set(itemKeys).size!==itemKeys.length)return NextResponse.json({error:"The same product option appears more than once. Please review your cart."},{status:400});
  const db=createAdminClient();const {data:result,error}=await db.rpc("create_public_order",{p_store_id:input.storeId,p_customer_name:input.customerName,p_customer_phone:input.customerPhone,p_delivery_address:input.address,p_fulfillment_method:input.fulfillmentMethod,p_items:input.items});
  if(error||!result?.length){console.error("[checkout] create_public_order failed",{code:error?.code,message:error?.message,details:error?.details,hint:error?.hint,storeId:input.storeId});return NextResponse.json({error:error?.message??"Could not create order. Please try again or contact the store."},{status:400});}
  const trackingToken=randomBytes(32).toString("hex");
  const {error:tokenError}=await db.from("orders").update({tracking_token:trackingToken}).eq("id",result[0].order_id);
  if(tokenError){console.error("[checkout] tracking token save failed",tokenError);return NextResponse.json({error:"Your order was created, but its tracking link could not be prepared. Contact the store with order "+result[0].order_number+"."},{status:500});}
  return NextResponse.json({ok:true,orderId:result[0].order_id,orderNumber:result[0].order_number,orderTotal:result[0].order_total,trackingToken},{status:201});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Order could not be placed."},{status:400});}
}