import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";
export async function GET(request:Request){
  const storeId=new URL(request.url).searchParams.get("storeId")??"";
  const access=await getMerchantStore(storeId);
  if(!access)return NextResponse.json({error:"Store not found or access denied."},{status:404});
  const orders=await prisma.order.findMany({where:{storeId},include:{customer:true,items:true,payment:true},orderBy:{createdAt:"desc"},take:100});
  return NextResponse.json({orders});
}