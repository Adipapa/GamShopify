import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";

const schema=z.object({
 storeId:z.string().uuid(),
 accepting_orders:z.boolean(),
 delivery_enabled:z.boolean(),
 pickup_enabled:z.boolean()
});
export async function PATCH(request:Request){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)return NextResponse.json({error:"Authentication required."},{status:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid order settings."},{status:400});
 const {storeId,...settings}=parsed.data;
 const {data,error}=await db.from("stores").update(settings).eq("id",storeId).eq("owner_id",user.id).select("id,accepting_orders,delivery_enabled,pickup_enabled").maybeSingle();
 if(error||!data)return NextResponse.json({error:"Could not save order settings."},{status:400});
 return NextResponse.json({ok:true,settings:data});
}
