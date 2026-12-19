import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";

const schema=z.object({body:z.string().trim().min(1).max(3000)});
type Context={params:Promise<{id:string}>};
export async function GET(_request:Request,{params}:Context){
 const {id}=await params;
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const db=createAdminClient();
 const {data:complaint}=await db.from("order_complaints").select("id").eq("id",id).eq("owner_id",user.id).maybeSingle();
 if(!complaint)return NextResponse.json({error:"Complaint not found."},{status:404});
 const {data,error}=await db.from("complaint_messages").select("id,sender_role,sender_id,body,created_at").eq("complaint_id",id).order("created_at",{ascending:true});
 if(error)return NextResponse.json({error:"Could not load messages."},{status:500});
 return NextResponse.json({messages:data??[]});
}
export async function POST(request:Request,{params}:Context){
 const {id}=await params;
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Enter a response of up to 3,000 characters."},{status:400});
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const db=createAdminClient();
 const {data:complaint}=await db.from("order_complaints").select("id,order_number,store_id,owner_id").eq("id",id).eq("owner_id",user.id).maybeSingle();
 if(!complaint)return NextResponse.json({error:"Complaint not found."},{status:404});
 const {data:message,error}=await db.from("complaint_messages").insert({complaint_id:id,sender_role:"merchant",sender_id:user.id,body:parsed.data.body}).select("id,sender_role,sender_id,body,created_at").single();
 if(error)return NextResponse.json({error:"Could not send response. Please try again."},{status:500});
 await db.from("audit_logs").insert({store_id:complaint.store_id,action:"merchant.complaint.responded",target_type:"order_complaint",target_id:id,details:{order_number:complaint.order_number,message_id:message.id}});
 await db.from("merchant_notifications").insert({owner_id:user.id,store_id:complaint.store_id,title:"Your complaint response was sent",body:"Your response for order "+complaint.order_number+" was recorded.",href:"/dashboard/complaints"});
 return NextResponse.json({message},{status:201});
}
