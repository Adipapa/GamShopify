import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";

const schema=z.object({
 status:z.enum(["open","under_review","awaiting_customer","resolved","rejected"]),
 resolution:z.string().trim().max(2000).default(""),
 internalNote:z.string().trim().max(2000).default("")
});
export async function PATCH(request:Request,context:{params:Promise<{id:string}>}){
 const auth=await createClient();const {data:{user:actor}}=await auth.auth.getUser();
 if(!actor)return NextResponse.json({error:"Authentication required."},{status:401});
 if(!actor.email||!platformAdminEmails.includes(actor.email.toLowerCase()))return NextResponse.json({error:"Super Admin access required."},{status:403});
 const {id}=await context.params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return NextResponse.json({error:"Invalid complaint ID."},{status:400});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid complaint update."},{status:400});
 if(["resolved","rejected"].includes(parsed.data.status)&&!parsed.data.resolution)return NextResponse.json({error:"Add a customer-facing resolution before closing this complaint."},{status:400});
 const db=createAdminClient();
 const {data:current,error:lookupError}=await db.from("order_complaints").select("id,store_id,status").eq("id",id).maybeSingle();
 if(lookupError||!current)return NextResponse.json({error:"Complaint not found."},{status:404});
 const closed=["resolved","rejected"].includes(parsed.data.status);
 const {error:updateError}=await db.from("order_complaints").update({
  status:parsed.data.status,admin_resolution:parsed.data.resolution||null,
  admin_internal_note:parsed.data.internalNote||null,resolved_at:closed?new Date().toISOString():null,
  resolved_by:closed?actor.id:null,updated_at:new Date().toISOString()
 }).eq("id",id);
 if(updateError)return NextResponse.json({error:"Could not update complaint."},{status:500});
 const {error:auditError}=await db.from("audit_logs").insert({actor_id:actor.id,store_id:current.store_id,action:"admin.complaint.updated",target_type:"order_complaint",target_id:id,details:{previous_status:current.status,status:parsed.data.status,resolution:parsed.data.resolution||null}});
 if(auditError)return NextResponse.json({error:"Complaint updated, but audit logging failed. Please review the audit log."},{status:500});
 return NextResponse.json({ok:true,status:parsed.data.status});
}
