import {NextResponse,after} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
import {env} from "@/lib/env";
import {dispatchVendorPayout} from "@/lib/modempay/vendor-payout";
import {enforceRateLimit,rateLimitHeaders} from "@/lib/rate-limit";
const schema=z.string().uuid();

async function getOrderUrl(db:any,session:any){
 const {data:order}=await db.from("orders").select("order_number,store_id").eq("id",session.order_id).maybeSingle();
 const {data:store}=order?await db.from("stores").select("slug").eq("id",order.store_id).maybeSingle():{data:null};
 if(!order||!store)return null;
 return "/shop/"+encodeURIComponent(store.slug)+"/order/"+encodeURIComponent(order.order_number)+"?key="+encodeURIComponent(session.tracking_token);
}

export async function GET(request:Request){
 const limit=await enforceRateLimit(request,"checkout-status",120,60);
 if(limit.unavailable)return NextResponse.json({error:"Status lookup is temporarily unavailable."},{status:503,headers:rateLimitHeaders(limit)});
 if(!limit.allowed)return NextResponse.json({error:"Too many status checks. Please wait a moment and refresh."},{status:429,headers:rateLimitHeaders(limit)});
 const id=new URL(request.url).searchParams.get("session")||"";
 if(!schema.safeParse(id).success)return NextResponse.json({error:"Invalid checkout session."},{status:400});
 const db=createAdminClient();
 const {data:session,error}=await db.from("checkout_sessions").select("id,status,order_id,tracking_token,provider_reference,total,currency,owner_id,store_id").eq("id",id).maybeSingle();
 if(error||!session)return NextResponse.json({error:"Checkout session not found."},{status:404});

 if(session.status==="paid"&&session.order_id&&session.tracking_token){
  after(async()=>{
   const payout=await dispatchVendorPayout(session.order_id);
   if(["failed","initiating","reservation_failed","wallet_not_configured","not_configured","destination_review"].includes(payout.status)){
    console.error("[modempay] paid checkout payout requires attention",{orderId:session.order_id,status:payout.status,message:payout.message});
   }
  });
  const orderUrl=await getOrderUrl(db,session);
  return orderUrl?NextResponse.json({status:"paid",orderUrl}):NextResponse.json({error:"Paid order is being prepared. Refresh shortly."},{status:503});
 }

 // The browser return is not proof of payment. Reconcile directly with Modem Pay
 // so a delayed/missed webhook cannot leave a genuinely paid checkout spinning.
 if(session.status==="pending"&&session.provider_reference&&env.MODEMPAY_SECRET_KEY){
  try{
   const modemPayOrigin=new URL(env.MODEMPAY_API_BASE_URL).origin;
   // Hosted checkout intents are retrieved from the public v1 payment-intent endpoint.
   const response=await fetch(modemPayOrigin+"/v1/payments/"+encodeURIComponent(session.provider_reference),{
    method:"GET",
    headers:{Authorization:"Bearer "+env.MODEMPAY_SECRET_KEY.trim(),"Content-Type":"application/json"},
    cache:"no-store"
   });
   const body=await response.json().catch(()=>({}));
   const intent=body?.data??body;
   const providerId=String(intent?.payment_intent_id??intent?.id??"");
   const amount=Number(intent?.amount);
   const currency=String(intent?.currency??"").toUpperCase();
   const metadata=intent?.metadata??{};
   const metadataSession=metadata.checkout_session_id??metadata.session_id;
   const verified= response.ok
    && intent?.status==="completed"
    && intent?.test_mode!==true
    && providerId===session.provider_reference
    && Number.isFinite(amount)
    && Math.round(amount*100)===Math.round((String(session.currency||"GMD").toUpperCase()==="GMD"?Math.ceil(Number(session.total)-1e-9):Number(session.total))*100)
    && currency===String(session.currency||"GMD").toUpperCase()
    && (!metadataSession||metadataSession===session.id);

   if(verified){
    const {data:finalized,error:finalizeError}=await db.rpc("finalize_paid_checkout_session",{
     p_session_id:session.id,
     p_payment_intent_id:session.provider_reference,
     p_amount:amount,
     p_currency:currency,
     p_event_id:"return-status-"+session.provider_reference,
     p_provider_payload:intent
    });
    if(finalizeError||!finalized?.order_id){
     console.error("[modempay] verified return payment could not be finalized",{sessionId:session.id,message:finalizeError?.message});
     return NextResponse.json({error:"Payment is confirmed by Modem Pay, but the order is still being finalized. Please keep this page open; do not pay again."},{status:503});
    }
    if(!finalized.already_paid){
     const totalText=new Intl.NumberFormat("en-GM",{style:"currency",currency}).format(Number(finalized.total));
     const {error:noticeError}=await db.from("merchant_notifications").insert({
      owner_id:finalized.owner_id,store_id:finalized.store_id,order_id:finalized.order_id,
      title:"New paid order "+finalized.order_number,
      body:String(finalized.customer_name||"A customer")+" placed an order · "+totalText,
      href:"/dashboard/orders"
     });
     if(noticeError)console.error("[notifications] paid order alert failed",noticeError);
    }
    after(async()=>{
     const payout=await dispatchVendorPayout(finalized.order_id);
     if(["failed","initiating","reservation_failed","wallet_not_configured","not_configured","destination_review"].includes(payout.status)){
      console.error("[modempay] verified return payout requires attention",{orderId:finalized.order_id,status:payout.status,message:payout.message});
     }
    });
    const paidSession={...session,status:"paid",order_id:finalized.order_id,tracking_token:finalized.tracking_token};
    const orderUrl=await getOrderUrl(db,paidSession);
    return orderUrl?NextResponse.json({status:"paid",orderUrl,verifiedBy:"provider"}):NextResponse.json({error:"Payment is confirmed and the order was created, but the receipt is still being prepared."},{status:503});
   }

   const providerStatus=String(intent?.status??"").toLowerCase();
   if(response.ok&&["failed","cancelled","abandoned","expired","requires_payment_method"].includes(providerStatus)){
    const failedStatus=providerStatus==="cancelled"?"cancelled":"failed";
    const rawReason=String(intent?.failure_reason??intent?.last_payment_error?.message??"").trim();
    const reason=rawReason?rawReason.slice(0,180):"The payment was declined or could not be completed.";
    const friendlyReason=/insufficient|not enough funds|low balance/i.test(reason)
     ?"The mobile money account did not have enough funds. Please top up and try again."
     :reason;
    await db.from("checkout_sessions").update({status:failedStatus,provider_payload:intent,updated_at:new Date().toISOString()}).eq("id",session.id).eq("status","pending");
    return NextResponse.json({status:failedStatus,message:providerStatus==="cancelled"?"You cancelled the payment. No order was created.":friendlyReason});
   }
  }catch(error){
   console.error("[modempay] payment status reconciliation unavailable",{sessionId:session.id,message:error instanceof Error?error.message:"Unknown error"});
  }
 }
 return NextResponse.json({status:session.status});
}
