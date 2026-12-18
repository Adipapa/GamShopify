import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const auth=await createClient();const {data:{user}}=await auth.auth.getUser();
 if(!user?.email||!platformAdminEmails.includes(user.email.toLowerCase()))return NextResponse.json({error:"Not authorised."},{status:403});
 const {id}=await params;const body=await request.json().catch(()=>null);if(typeof body?.enabled!=="boolean")return NextResponse.json({error:"Invalid badge setting."},{status:400});
 const db=createAdminClient();const {data:verification}=await db.from("store_verifications").select("store_id,status").eq("id",id).maybeSingle();
 if(!verification||verification.status!=="approved")return NextResponse.json({error:"Business verification must be approved first."},{status:409});
 const {error}=await db.from("stores").update({trusted_seller:body.enabled}).eq("id",verification.store_id);
 if(error)return NextResponse.json({error:"Could not update Trusted Seller status."},{status:500});
 await db.from("audit_logs").insert({actor_id:user.id,store_id:verification.store_id,action:body.enabled?"trusted_seller_awarded":"trusted_seller_revoked",target_type:"store_verification",target_id:id});
 return NextResponse.json({ok:true});
}
