import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";
const schema=z.object({storeId:z.string().min(1),status:z.enum(["CONFIRMED","PROCESSING","READY_FOR_PICKUP","OUT_FOR_DELIVERY","COMPLETED","CANCELLED"])});
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;const parsed=schema.safeParse(await request.json());
  if(!parsed.success)return NextResponse.json({error:"Invalid order status."},{status:400});
  const access=await getMerchantStore(parsed.data.storeId);
  if(!access||!["OWNER","ADMIN","MANAGER"].includes(access.role))return NextResponse.json({error:"Store not found or access denied."},{status:404});
  const result=await prisma.order.updateMany({where:{id,storeId:parsed.data.storeId},data:{status:parsed.data.status}});
  if(!result.count)return NextResponse.json({error:"Order not found."},{status:404});
  return NextResponse.json({success:true});
}