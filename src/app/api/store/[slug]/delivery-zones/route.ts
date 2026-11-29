import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(_request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const store=await prisma.store.findFirst({where:{slug,status:"ACTIVE"},select:{id:true,currency:true}});
 if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 const zones=await prisma.deliveryZone.findMany({where:{storeId:store.id,active:true},select:{id:true,name:true,fee:true,currency:true},orderBy:{name:"asc"}});
 return NextResponse.json({zones:zones.map(z=>({...z,fee:Number(z.fee)}))});
}