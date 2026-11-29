import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";
const schema=z.object({storeId:z.string().min(1),name:z.string().trim().min(2).max(80),fee:z.number().nonnegative()});
export async function GET(request:Request){
 const storeId=new URL(request.url).searchParams.get("storeId")??"";const access=await getMerchantStore(storeId);
 if(!access)return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const zones=await prisma.deliveryZone.findMany({where:{storeId},orderBy:{name:"asc"}});
 return NextResponse.json({zones});
}
export async function POST(request:Request){
 const parsed=schema.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Enter a zone name and valid delivery fee."},{status:400});
 const access=await getMerchantStore(parsed.data.storeId);if(!access||!["OWNER","ADMIN","MANAGER"].includes(access.role))return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const zone=await prisma.deliveryZone.create({data:{storeId:access.store.id,name:parsed.data.name,fee:parsed.data.fee,currency:access.store.currency}});
 return NextResponse.json({zone},{status:201});
}