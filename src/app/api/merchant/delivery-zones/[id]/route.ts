import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";
const schema=z.object({storeId:z.string().min(1),name:z.string().trim().min(2).max(80).optional(),fee:z.number().nonnegative().optional(),active:z.boolean().optional()});
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const parsed=schema.safeParse(await request.json());if(!parsed.success)return NextResponse.json({error:"Invalid delivery zone."},{status:400});
 const {storeId,...data}=parsed.data;const access=await getMerchantStore(storeId);
 if(!access||!["OWNER","ADMIN","MANAGER"].includes(access.role))return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const updated=await prisma.deliveryZone.updateMany({where:{id,storeId},data});
 if(!updated.count)return NextResponse.json({error:"Delivery zone not found."},{status:404});
 return NextResponse.json({success:true});
}
export async function DELETE(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const storeId=new URL(request.url).searchParams.get("storeId")??"";const access=await getMerchantStore(storeId);
 if(!access||!["OWNER","ADMIN"].includes(access.role))return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const deleted=await prisma.deliveryZone.deleteMany({where:{id,storeId}});if(!deleted.count)return NextResponse.json({error:"Delivery zone not found."},{status:404});
 return NextResponse.json({success:true});
}