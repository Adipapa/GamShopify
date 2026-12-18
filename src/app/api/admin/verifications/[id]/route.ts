import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user?.email||!platformAdminEmails.includes(user.email.toLowerCase()))return NextResponse.json({error:"Not authorised."},{status:403});
 const {id}=await params;const body=await request.json().catch(()=>null);
 if(!body||!["approved","rejected","more_info_required","suspended"].includes(body.status))return NextResponse.json({error:"Invalid review decision."},{status:400});
 const admin=createAdminClient();const {data:record,error}=await admin.from("store_verifications").select("id,store_id").eq("id",id).maybeSingle();
 if(error||!record)return NextResponse.json({error:"Verification record not found."},{status:404});
 const {error:updateError}=await admin.from("store_verifications").update({status:body.status,admin_notes:typeof body.notes==="string"?body.notes.slice(0,2000):null,reviewed_at:new Date().toISOString(),reviewer_id:user.id}).eq("id",id);
 if(updateError)return NextResponse.json({error:"Could not update verification."},{status:500});
 const {error:storeError}=await admin.from("stores").update({verified_business:body.status==="approved"}).eq("id",record.store_id);
 if(storeError)return NextResponse.json({error:"Review saved, but the public badge could not be updated."},{status:500});
 await admin.from("audit_logs").insert({actor_id:user.id,store_id:record.store_id,action:"business_verification_"+body.status,target_type:"store_verification",target_id:id,details:{notes:typeof body.notes==="string"?body.notes.slice(0,2000):null}});
 return NextResponse.json({ok:true});
}
