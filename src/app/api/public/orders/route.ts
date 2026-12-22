import {NextResponse} from "next/server";
import {randomBytes} from "node:crypto";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import webpush from "web-push";
import {env} from "@/lib/env";
const schema=z.object({storeId:z.string().uuid(),customerName:z.string().trim().min(2).max(100),customerPhone:z.string().trim().min(6).max(30),address:z.string().max(500).optional().default(""),fulfillmentMethod:z.enum(["delivery","pickup"]),deliveryZoneId:z.string().uuid().nullable().optional(),items:z.array(z.object({productId:z.string().uuid(),quantity:z.number().int().min(1).max(30),size:z.string().trim().min(1).max(40).optional(),color:z.string().trim().min(1).max(40).optional()})).min(1).max(30)});
export async function POST(request:Request){
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Check your contact details and order."},{status:400});
 try{
  const input=parsed.data;if(input.fulfillmentMethod==="delivery"&&!input.address.trim())return NextResponse.json({error:"Enter your delivery address."},{status:400});
  if(input.fulfillmentMethod==="delivery"&&!input.deliveryZoneId)return NextResponse.json({error:"Choose a delivery area."},{status:400});
  if(input.fulfillmentMethod==="pickup"&&input.deliveryZoneId)return NextResponse.json({error:"Pickup orders cannot include a delivery area."},{status:400});
  const itemKeys=input.items.map(item=>item.productId+":"+(item.size??""));
  if(new Set(itemKeys).size!==itemKeys.length)return NextResponse.json({error:"The same product option appears more than once. Please review your cart."},{status:400});
  const db=createAdminClient();
  const {data:store,error:storeError}=await db.from("stores").select("owner_id").eq("id",input.storeId).eq("status","published").maybeSingle();
  if(storeError||!store)return NextResponse.json({error:"This store is not accepting orders."},{status:404});
  let deliveryFee=0;
  if(input.fulfillmentMethod==="delivery"){
    const {data:zone,error:zoneError}=await db.from("delivery_zones").select("id,charge").eq("id",input.deliveryZoneId!).eq("store_id",input.storeId).eq("owner_id",store.owner_id).eq("is_active",true).maybeSingle();
    if(zoneError||!zone)return NextResponse.json({error:"The selected delivery area is no longer available. Please select another area."},{status:400});
    deliveryFee=Number(zone.charge);
  }
  // The deployed create_public_order RPC currently has six parameters. Delivery-zone
  // validation and authoritative pricing are handled server-side immediately below.
  const {data:result,error}=await db.rpc("create_public_order",{p_store_id:input.storeId,p_customer_name:input.customerName,p_customer_phone:input.customerPhone,p_delivery_address:input.address,p_fulfillment_method:input.fulfillmentMethod,p_items:input.items});
  if(error||!result?.length){console.error("[checkout] create_public_order failed",{code:error?.code,message:error?.message,details:error?.details,hint:error?.hint,storeId:input.storeId});return NextResponse.json({error:error?.message??"Could not create order. Please try again or contact the store."},{status:400});}
  const {data:orderAmounts,error:amountsError}=await db.from("orders").select("owner_id,subtotal").eq("id",result[0].order_id).single();
  if(amountsError||!orderAmounts)return NextResponse.json({error:"Your order was created, but its total could not be verified. Contact the store before paying."},{status:500});
  const {data:vendorPaymentConnection}=env.MODEMPAY_SECRET_KEY?await db.from("payment_connections").select("status,metadata").eq("store_id",input.storeId).eq("owner_id",orderAmounts.owner_id).eq("provider","modem_pay").maybeSingle():{data:null};
  const vendorPayoutDetails=(vendorPaymentConnection?.metadata??{}) as Record<string,unknown>;
  const onlinePaymentAvailable=vendorPaymentConnection?.status==="connected"&&typeof vendorPayoutDetails.payout_account_number==="string"&&!!vendorPayoutDetails.payout_account_number&&typeof vendorPayoutDetails.settlement_network_code==="string";
  const onlineTransactionFee=onlinePaymentAvailable?Math.round(Number(orderAmounts.subtotal)*0.02*100)/100:0;
  const orderTotal=Number(orderAmounts.subtotal)+deliveryFee+onlineTransactionFee;
  const {error:feeError}=await db.from("orders").update({delivery_zone_id:input.fulfillmentMethod==="delivery"?input.deliveryZoneId:null,delivery_fee:deliveryFee,online_transaction_fee:onlineTransactionFee,total:orderTotal}).eq("id",result[0].order_id);
  if(feeError){console.error("[checkout] order fee save failed",feeError);return NextResponse.json({error:"Your order was created, but its delivery or online transaction fee could not be saved. Contact the store before paying."},{status:500});}
  const trackingToken=randomBytes(32).toString("hex");
  const {error:tokenError}=await db.from("orders").update({tracking_token:trackingToken}).eq("id",result[0].order_id);
  if(tokenError){console.error("[checkout] tracking token save failed",tokenError);return NextResponse.json({error:"Your order was created, but its tracking link could not be prepared. Contact the store with order "+result[0].order_number+"."},{status:500});}
  const {data:store}=await db.from("stores").select("owner_id,name").eq("id",input.storeId).maybeSingle();
  if(store){
   const title="New order "+result[0].order_number;
   const body=input.customerName+" placed an order · "+new Intl.NumberFormat("en-GM",{style:"currency",currency:"GMD"}).format(orderTotal);
   const {error:noticeError}=await db.from("merchant_notifications").insert({owner_id:store.owner_id,store_id:input.storeId,order_id:result[0].order_id,title,body,href:"/dashboard/orders"});
   if(noticeError)console.error("[notifications] could not save order alert",noticeError);
   const publicKey=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,privateKey=process.env.VAPID_PRIVATE_KEY;
   if(publicKey&&privateKey){
    try{
     webpush.setVapidDetails(process.env.VAPID_SUBJECT||"mailto:support@vendora.gm",publicKey,privateKey);
     const {data:subs}=await db.from("merchant_push_subscriptions").select("id,subscription").eq("owner_id",store.owner_id);
     await Promise.all((subs??[]).map(async sub=>{try{await webpush.sendNotification(sub.subscription as webpush.PushSubscription,JSON.stringify({title,body,url:"/dashboard/orders",tag:"order-"+result[0].order_id}));}catch(error){const status=(error as {statusCode?:number})?.statusCode;if(status===404||status===410)await db.from("merchant_push_subscriptions").delete().eq("id",sub.id);else console.error("[notifications] push delivery failed",error);}}));
    }catch(error){console.error("[notifications] push setup failed",error);}
   }
  }
  return NextResponse.json({ok:true,orderId:result[0].order_id,orderNumber:result[0].order_number,orderTotal,trackingToken},{status:201});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Order could not be placed."},{status:400});}
}