import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";

const updateSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().max(2000).nullable().optional(),
  price: z.number().nonnegative().nullable().optional(),
  stock: z.number().int().nonnegative().nullable().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional()
});

export async function PATCH(request: Request, { params }: { params: Promise<{id:string}> }) {
  const {id}=await params;
  const parsed=updateSchema.safeParse(await request.json());
  if(!parsed.success) return NextResponse.json({error:"Invalid product update."},{status:400});
  const {storeId,...data}=parsed.data;
  const access=await getMerchantStore(storeId);
  if(!access||!["OWNER","ADMIN","MANAGER"].includes(access.role)) return NextResponse.json({error:"Store not found or access denied."},{status:404});
  const existing=await prisma.product.findFirst({where:{id,storeId}});
  if(!existing) return NextResponse.json({error:"Product not found."},{status:404});
  const product=await prisma.product.update({where:{id},data});
  return NextResponse.json({product});
}

export async function DELETE(request: Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;const storeId=new URL(request.url).searchParams.get("storeId")??"";
  const access=await getMerchantStore(storeId);
  if(!access||!["OWNER","ADMIN"].includes(access.role)) return NextResponse.json({error:"Store not found or access denied."},{status:404});
  const result=await prisma.product.deleteMany({where:{id,storeId}});
  if(!result.count) return NextResponse.json({error:"Product not found."},{status:404});
  return NextResponse.json({success:true});
}