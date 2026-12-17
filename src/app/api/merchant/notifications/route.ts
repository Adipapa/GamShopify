import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function GET(){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorised"},{status:401});
 const {data,error}=await db.from("merchant_notifications").select("id,title,body,href,read_at,created_at").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(30);
 if(error)return NextResponse.json({error:"Could not load notifications."},{status:500});
 return NextResponse.json({notifications:data??[]});
}
export async function PATCH(request:Request){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorised"},{status:401});
 const body=await request.json().catch(()=>({}));const ids=Array.isArray(body.ids)?body.ids.filter((x:unknown)=>typeof x==="string").slice(0,50):[];
 let query=db.from("merchant_notifications").update({read_at:new Date().toISOString()}).eq("owner_id",user.id);
 if(ids.length)query=query.in("id",ids);else query=query.is("read_at",null);
 const {error}=await query;if(error)return NextResponse.json({error:"Could not update notifications."},{status:500});
 return NextResponse.json({ok:true});
}