import {NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {env} from "@/lib/env";
import {calculateVendoraCommission,VENDORA_COMMISSION_BPS} from "@/lib/commission";
import {enforceRateLimit,rateLimitHeaders} from "@/lib/rate-limit";

const schema=z.object({
 storeId:z.string().uuid(),
 customerName:z.string().trim().min(2).max(100),
 customerPhone:z.string().trim().min(6).max(30),
 address:z.string().max(500).optional().default(""),
 fulfillmentMethod:z.enum(["delivery","pickup"]),
 deliveryZoneId:z.string().uuid().nullable().optional(),
 items:z.array(z.object({productId:z.string().uuid(),quantity:z.number().int().min(1).max(30),size:z.string().trim().min(1).max(40).optional(),color:z.string().trim().min(1).max(40).optional()})).min(1).max(30)
});
export async function POST(request:Request){
 const globalLimit=await enforceRateLimit(request,"checkout-global",25,600);
 if(globalLimit.unavailable)return NextResponse.json({error:"Checkout is temporarily unavailable. Please try again shortly."},{status:503,headers:rateLimitHeaders(globalLimit)});
 if(!globalLimit.allowed)return NextResponse.json({error:"Too many checkout attempts. Please wait a few minutes and try again."},{status:429,headers:rateLimitHeaders(globalLimit)});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Check your checkout details and try again."},{status:400});
 const storeLimit=await enforceRateLimit(request,"checkout-store:"+parsed.data.storeId,8,600);
 if(storeLimit.unavailable)return NextResponse.json({error:"Checkout is temporarily unavailable. Please try again shortly."},{status:503,headers:rateLimitHeaders(storeLimit)});
 if(!storeLimit.allowed)return NextResponse.json({error:"Too many checkout attempts for this store. Please wait a few minutes and try again."},{status:429,headers:rateLimitHeaders(storeLimit)});
 if(!env.MODEMPAY_SECRET_KEY||!/^sk_(live|test)_/.test(env.MODEMPAY_SECRET_KEY.trim()))return NextResponse.json({error:"Online payment is temporarily unavailable. Please contact the store."},{status:503});
 try{
  const input=parsed.data;
  if(input.fulfillmentMethod==="delivery"&&(!input.address.trim()||!input.deliveryZoneId))return NextResponse.json({error:"Choose a delivery area and enter your delivery address."},{status:400});
  if(input.fulfillmentMethod==="pickup"&&input.deliveryZoneId)return NextResponse.json({error:"Pickup cannot include a delivery area."},{status:400});
  const keys=input.items.map(x=>x.productId+":"+(x.size??"")+":"+(x.color??""));
  if(new Set(keys).size!==keys.length)return NextResponse.json({error:"Remove duplicate product options from your cart."},{status:400});
  const db=createAdminClient();
  const {data:store}=await db.from("stores").select("id,owner_id,name,slug,currency,status,accepting_orders,delivery_enabled,pickup_enabled").eq("id",input.storeId).eq("status","published").maybeSingle();
  if(!store)return NextResponse.json({error:"This store is not accepting orders."},{status:404});
  if(store.accepting_orders===false)return NextResponse.json({error:"This store is temporarily not accepting new orders."},{status:409});
  if(input.fulfillmentMethod==="delivery"&&!store.delivery_enabled)return NextResponse.json({error:"This store does not offer delivery."},{status:400});
  if(input.fulfillmentMethod==="pickup"&&!store.pickup_enabled)return NextResponse.json({error:"This store does not offer pickup."},{status:400});
  let deliveryFee=0;
  if(input.fulfillmentMethod==="delivery"){
   const {data:zone}=await db.from("delivery_zones").select("id,charge").eq("id",input.deliveryZoneId!).eq("store_id",store.id).eq("owner_id",store.owner_id).eq("is_active",true).maybeSingle();
   if(!zone)return NextResponse.json({error:"That delivery area is no longer available. Please choose another."},{status:400});
   deliveryFee=Number(zone.charge);
  }
  const productIds=[...new Set(input.items.map(x=>x.productId))];
  const {data:products,error:productsError}=await db.from("products").select("id,price,is_active,attributes,track_inventory,stock_quantity").eq("store_id",store.id).in("id",productIds);
  if(productsError||!products||products.length!==productIds.length||products.some(p=>!p.is_active))return NextResponse.json({error:"One or more products are no longer available. Refresh your cart."},{status:409});
  const productById=new Map(products.map(p=>[p.id,p]));
  for(const item of input.items){
   const product=productById.get(item.productId);
   if(!product)return NextResponse.json({error:"A product is no longer available."},{status:409});
   if(product.track_inventory&&Number(product.stock_quantity)<item.quantity)return NextResponse.json({error:"There is not enough stock for one of the items in your cart."},{status:409});
   const attrs=(product.attributes??{}) as Record<string,unknown>;
   const sizes=Array.isArray(attrs.sizes)?attrs.sizes.filter((x):x is string=>typeof x==="string"):[];
   if(sizes.length&&!item.size)return NextResponse.json({error:"Please select a size for every required product."},{status:400});
   if(item.size&&(!sizes.length||!sizes.includes(item.size)))return NextResponse.json({error:"A selected product size is no longer available."},{status:400});
  }
  const priceById=new Map(products.map(p=>[p.id,Number(p.price)]));
  const subtotal=input.items.reduce((sum,item)=>sum+(priceById.get(item.productId)??0)*item.quantity,0);
  const {data:connection}=await db.from("payment_connections").select("status,metadata").eq("store_id",store.id).eq("owner_id",store.owner_id).eq("provider","modem_pay").maybeSingle();
  const payout=(connection?.metadata??{}) as Record<string,unknown>;
  if(connection?.status!=="connected"||typeof payout.payout_account_number!=="string"||!payout.payout_account_number||typeof payout.settlement_network_code!=="string")return NextResponse.json({error:"This store has not completed its online payment setup. Please contact the store."},{status:409});
  const payoutAvailableAt = typeof payout.payout_available_at === "string" ? Date.parse(payout.payout_available_at) : 0;
  if (Number.isFinite(payoutAvailableAt) && payoutAvailableAt > Date.now()) {
   return NextResponse.json({error:"This store recently changed from one Wave number to another. The 48-hour payout security hold is active; please try again later."},{status:409});
  }
  const onlineTransactionFee=calculateVendoraCommission(subtotal);
  // The customer pays only the product subtotal and delivery. Vendora's commission is deducted from the vendor's proceeds after payment.
  const total=Math.round((subtotal+deliveryFee)*100)/100;
  if(total<=0)return NextResponse.json({error:"The checkout total must be greater than zero."},{status:400});
  const sessionId=randomUUID();
  const checkoutData={customerName:input.customerName,customerPhone:input.customerPhone,address:input.address,fulfillmentMethod:input.fulfillmentMethod,deliveryZoneId:input.deliveryZoneId??null,items:input.items,commissionPayer:"vendor"};
  const {error:insertError}=await db.from("checkout_sessions").insert({id:sessionId,owner_id:store.owner_id,store_id:store.id,checkout_data:checkoutData,subtotal,delivery_fee:deliveryFee,online_transaction_fee:onlineTransactionFee,total,currency:store.currency||"GMD"});
  if(insertError){console.error("[checkout] checkout session insert failed",{code:insertError.code,message:insertError.message,details:insertError.details,hint:insertError.hint});throw new Error("Could not prepare secure checkout. Please try again.");}
  const appUrl=env.NEXT_PUBLIC_APP_URL.replace(/\/+$/,"");
  const returnUrl=appUrl+"/shop/"+encodeURIComponent(store.slug)+"/checkout/return?session="+sessionId;
  const callbackUrl=appUrl+"/api/modem/webhook";
  const cancelUrl=returnUrl+"&payment=cancelled";
  const response=await fetch(env.MODEMPAY_API_BASE_URL+"/payments",{method:"POST",headers:{Authorization:"Bearer "+env.MODEMPAY_SECRET_KEY,"Content-Type":"application/json"},body:JSON.stringify({data:{amount:total,currency:store.currency||"GMD",customer_name:input.customerName,customer_phone:input.customerPhone,return_url:returnUrl,cancel_url:cancelUrl,callback_url:callbackUrl,external_reference:"VS-"+sessionId,metadata:{checkout_session_id:sessionId,store_id:store.id,vendora_commission_bps:VENDORA_COMMISSION_BPS},from_sdk:false}}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  const intent=result?.data??result;
  if(!response.ok||!intent?.payment_intent_id||!intent?.payment_link){
   await db.from("checkout_sessions").update({status:"failed",updated_at:new Date().toISOString()}).eq("id",sessionId);
   console.error("[modempay] checkout session intent creation failed",response.status,{message:result?.message,error:result?.error});
   return NextResponse.json({error:result?.message||"Modem Pay could not start your payment. No order has been created."},{status:502});
  }
  const {error:saveError}=await db.from("checkout_sessions").update({provider_reference:intent.payment_intent_id,payment_link:intent.payment_link,updated_at:new Date().toISOString()}).eq("id",sessionId);
  if(saveError)throw new Error("Payment link was created but could not be securely linked. Contact support before retrying.");
  return NextResponse.json({ok:true,checkoutSessionId:sessionId,paymentUrl:intent.payment_link},{status:201});
 }catch(error){
  console.error("[checkout] payment-first checkout failed",error);
  return NextResponse.json({error:error instanceof Error?error.message:"Could not prepare payment."},{status:400});
 }
}
