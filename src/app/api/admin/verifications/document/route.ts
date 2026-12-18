import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";
export async function GET(request:Request){
 const auth=await createClient();const {data:{user}}=await auth.auth.getUser();if(!user?.email||!platformAdminEmails.includes(user.email.toLowerCase()))return NextResponse.json({error:"Not authorised."},{status:403});
 const path=new URL(request.url).searchParams.get("path");if(!path||path.split("/").length!==3)return NextResponse.json({error:"Invalid document path."},{status:400});
 const db=createAdminClient();const ownerId=path.split("/")[0];const {data:record}=await db.from("store_verifications").select("id").eq("owner_id",ownerId).contains("document_paths",[path]).maybeSingle();if(!record)return NextResponse.json({error:"Document is not attached to a submitted verification."},{status:404});const {data:doc,error}=await db.storage.from("verification-documents").createSignedUrl(path,90);
 if(error||!doc?.signedUrl)return NextResponse.json({error:"Could not create a private document link."},{status:404});
 return NextResponse.json({url:doc.signedUrl});
}
