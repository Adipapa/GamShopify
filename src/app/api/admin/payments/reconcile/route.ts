import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {platformAdminEmails} from "@/lib/env";

const schema=z.object({
  paymentId:z.string().uuid(),
  status:z.enum(["reconciled","exception"]),
  reference:z.string().trim().max(160).optional(),
  note:z.string().trim().max(500).optional()
});
export async function POST(request:Request){
  const session=await createClient();
  const {data:{user}}=await session.auth.getUser();
  if(!user?.email||!platformAdminEmails.includes(user.email.toLowerCase()))return NextResponse.json({error:"Admin access required."},{status:403});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Invalid reconciliation details."},{status:400});
  if(parsed.data.status==="reconciled"&&(parsed.data.reference??"").length<3)return NextResponse.json({error:"Enter the provider settlement reference before confirming."},{status:400});
  if(parsed.data.status==="exception"&&(parsed.data.note??"").length<3)return NextResponse.json({error:"Enter a reason for the reconciliation exception."},{status:400});
  const admin=createAdminClient();
  const {data,error}=await admin.from("payments").update({
    settlement_status:parsed.data.status,
    provider_settlement_reference:parsed.data.status==="reconciled"?parsed.data.reference:null,
    settlement_note:parsed.data.status==="exception"?parsed.data.note:null,
    settlement_at:parsed.data.status==="reconciled"?new Date().toISOString():null
  }).eq("id",parsed.data.paymentId).eq("status","paid").not("platform_fee_amount","is",null).select("id").maybeSingle();
  if(error)return NextResponse.json({error:"Could not update settlement record."},{status:500});
  if(!data)return NextResponse.json({error:"Paid commission record not found."},{status:404});
  return NextResponse.json({ok:true});
}