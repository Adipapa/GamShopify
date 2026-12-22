import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {dispatchVendorPayout} from "@/lib/modempay/vendor-payout";

const schema=z.object({
  orderId:z.string().uuid(),
  status:z.enum(["pending","confirmed","processing","ready","out_for_delivery","completed","cancelled"]),
  cancellationReason:z.string().trim().max(500).optional()
});

export async function POST(request:Request){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Authentication required"},{status:401});
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Invalid order update."},{status:400});
  if(parsed.data.status==="cancelled" && (parsed.data.cancellationReason??"").length<3){
    return NextResponse.json({error:"A cancellation reason is required."},{status:400});
  }
  const {error}=await supabase.rpc("update_order_status_with_inventory",{
    p_order_id:parsed.data.orderId,
    p_status:parsed.data.status,
    p_cancellation_reason:parsed.data.cancellationReason??null
  });
  if(error)return NextResponse.json({error:error.message||"Could not update order."},{status:400});
  const payout = parsed.data.status === "completed" ? await dispatchVendorPayout(parsed.data.orderId) : null;
  return NextResponse.json({ok:true,payoutStatus:payout?.status??null});
}