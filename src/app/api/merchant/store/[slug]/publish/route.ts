import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";

const schema=z.object({storeName:z.string().trim().min(2).max(80),config:z.record(z.string(),z.unknown())});
export async function POST(request:Request,{params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;const parsed=schema.safeParse(await request.json());
  if(!parsed.success) return NextResponse.json({error:"Invalid store content."},{status:400});
  const supabase=await createSupabaseServerClient();const {data:{user}}=await supabase.auth.getUser();
  if(!user) return NextResponse.json({error:"Authentication required."},{status:401});
  const dbUser=await prisma.user.findUnique({where:{authId:user.id},include:{memberships:{include:{merchant:{include:{stores:true}}}}}});
  const membership=dbUser?.memberships.find(m=>m.merchant.stores.some(s=>s.slug===slug));
  const store=membership?.merchant.stores.find(s=>s.slug===slug);
  if(!store||!membership||!["OWNER","ADMIN"].includes(membership.role)) return NextResponse.json({error:"Store not found or access denied."},{status:404});
  const nextVersion=await prisma.storeVersion.count({where:{storeId:store.id}})+1;
  const updated=await prisma.$transaction(async tx=>{
    const saved=await tx.store.update({where:{id:store.id},data:{name:parsed.data.storeName,config:parsed.data.config as Prisma.InputJsonValue,status:"ACTIVE"}});
    await tx.storeVersion.create({data:{storeId:store.id,version:nextVersion,config:parsed.data.config as Prisma.InputJsonValue}});
    return saved;
  });
  return NextResponse.json({store:{id:updated.id,slug:updated.slug,status:updated.status}});
}