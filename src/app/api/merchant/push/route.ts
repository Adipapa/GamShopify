import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
const valid=(v:unknown):v is {endpoint:string;keys:{p256dh:string;auth:string}}=>!!v&&typeof v==="object"&&typeof (v as any).endpoint==="string"&&!!(v as any).keys&&typeof (v as any).keys.p256dh==="string"&&typeof (v as any).keys.auth==="string";
export async function POST(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorised"},{status:401});
 const body=await request.json().catch(()=>null);if(!valid(body))return NextResponse.json({error:"Invalid push subscription."},{status:400});
 const {error}=await db.from("merchant_push_subscriptions").upsert({owner_id:user.id,endpoint:body.endpoint,subscription:body,updated_at:new Date().toISOString()},{onConflict:"endpoint"});
 if(error)return NextResponse.json({error:"Could not save notification settings."},{status:500});
 return NextResponse.json({ok:true});
}
export async function DELETE(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorised"},{status:401});
 const body=await request.json().catch(()=>({}));if(typeof body.endpoint!=="string")return NextResponse.json({error:"Invalid endpoint."},{status:400});
 const {error}=await db.from("merchant_push_subscriptions").delete().eq("owner_id",user.id).eq("endpoint",body.endpoint);
 if(error)return NextResponse.json({error:"Could not disable notifications."},{status:500});
 return NextResponse.json({ok:true});
}