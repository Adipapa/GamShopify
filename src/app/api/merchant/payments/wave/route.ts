import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";
import { encryptSecret } from "@/lib/payments/crypto";

const schema=z.object({storeId:z.string().min(1),apiKey:z.string().min(20),webhookSecret:z.string().min(12)});

export async function POST(request:Request) {
  const parsed=schema.safeParse(await request.json());
  if(!parsed.success) return NextResponse.json({error:"Enter the Wave API key and webhook signing secret."},{status:400});
  const access=await getMerchantStore(parsed.data.storeId);
  if(!access||!["OWNER","ADMIN"].includes(access.role)) return NextResponse.json({error:"Store not found or access denied."},{status:404});
  try {
    const encryptedCredentials=encryptSecret(JSON.stringify({apiKey:parsed.data.apiKey,webhookSecret:parsed.data.webhookSecret}));
    await prisma.paymentConnection.upsert({
      where:{storeId_provider:{storeId:access.store.id,provider:"WAVE"}},
      update:{encryptedCredentials,enabled:true},
      create:{storeId:access.store.id,provider:"WAVE",encryptedCredentials,enabled:true}
    });
    return NextResponse.json({connected:true,provider:"WAVE",message:"Credentials encrypted and saved. A live checkout test is still required before launch."});
  } catch {
    return NextResponse.json({error:"Secure credential storage is not configured. Contact the platform administrator."},{status:503});
  }
}