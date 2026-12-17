import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({status:z.enum(["approved","rejected"])});
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid review status."},{status:400});
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const db=createAdminClient();const {data:review}=await db.from("product_reviews").select("id,store_id").eq("id",id).maybeSingle();if(!review)return NextResponse.json({error:"Review not found."},{status:404});
 const {data:store}=await db.from("stores").select("id").eq("id",review.store_id).eq("owner_id",user.id).maybeSingle();if(!store)return NextResponse.json({error:"You cannot manage this review."},{status:403});
 const {error}=await db.from("product_reviews").update({status:parsed.data.status}).eq("id",id);if(error)return NextResponse.json({error:"Could not update review."},{status:500});
 return NextResponse.json({ok:true,status:parsed.data.status});
}
