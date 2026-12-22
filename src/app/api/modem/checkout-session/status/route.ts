import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.string().uuid();
export async function GET(request:Request){
 const id=new URL(request.url).searchParams.get("session")||"";
 if(!schema.safeParse(id).success)return NextResponse.json({error:"Invalid checkout session."},{status:400});
 const db=createAdminClient();
 const {data:session,error}=await db.from("checkout_sessions").select("status,order_id,tracking_token,expires_at").eq("id",id).maybeSingle();
 if(error||!session)return NextResponse.json({error:"Checkout session not found."},{status:404});
 if(session.status==="pending"&&new Date(session.expires_at)<new Date()){
  await db.from("checkout_sessions").update({status:"expired",updated_at:new Date().toISOString()}).eq("id",id).eq("status","pending");
  return NextResponse.json({status:"expired"});
 }
 if(session.status!=="paid"||!session.order_id||!session.tracking_token)return NextResponse.json({status:session.status});
 const {data:order}=await db.from("orders").select("order_number").eq("id",session.order_id).maybeSingle();
 const {data:store}=await db.from("stores").select("slug").eq("id",session.order_id? (await db.from("orders").select("store_id").eq("id",session.order_id).single()).data?.store_id : "").maybeSingle();
 if(!order||!store)return NextResponse.json({error:"Paid order is being prepared. Refresh shortly."},{status:503});
 return NextResponse.json({status:"paid",orderUrl:"/shop/"+encodeURIComponent(store.slug)+"/order/"+encodeURIComponent(order.order_number)+"?key="+encodeURIComponent(session.tracking_token)});
}
