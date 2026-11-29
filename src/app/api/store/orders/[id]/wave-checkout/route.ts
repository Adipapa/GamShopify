import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/payments/crypto";

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const order=await prisma.order.findUnique({where:{id},include:{store:{include:{paymentConnections:true}}}});
  if(!order||order.paymentStatus!=="UNPAID") return NextResponse.json({error:"Order is not available for payment."},{status:404});
  const connection=order.store.paymentConnections.find(p=>p.provider==="WAVE"&&p.enabled);
  if(!connection?.encryptedCredentials) return NextResponse.json({error:"This store has not connected Wave payments."},{status:409});
  const appUrl=process.env.NEXT_PUBLIC_APP_URL;
  if(!appUrl||!appUrl.startsWith("https://")) return NextResponse.json({error:"Secure public application URL is not configured."},{status:503});
  try {
    const credentials=JSON.parse(decryptSecret(connection.encryptedCredentials)) as {apiKey:string};
    const response=await fetch("https://api.wave.com/v1/checkout/sessions",{
      method:"POST",headers:{"Authorization":`Bearer ${credentials.apiKey}`,"Content-Type":"application/json"},
      body:JSON.stringify({
        amount:order.total.toString(),currency:order.currency,client_reference:order.id,
        success_url:`${appUrl}/order/${order.id}?payment=return`,error_url:`${appUrl}/order/${order.id}?payment=error`
      }),cache:"no-store"
    });
    if(!response.ok) return NextResponse.json({error:"Wave could not create a checkout session. Check the merchant's Wave API permissions."},{status:502});
    const checkout=await response.json() as {id:string;wave_launch_url:string};
    await prisma.payment.upsert({
      where:{orderId:order.id},
      update:{provider:"WAVE",providerReference:checkout.id,status:"PENDING",amount:order.total,currency:order.currency},
      create:{orderId:order.id,provider:"WAVE",providerReference:checkout.id,status:"PENDING",amount:order.total,currency:order.currency}
    });
    await prisma.order.update({where:{id:order.id},data:{paymentStatus:"PENDING"}});
    return NextResponse.json({checkoutUrl:checkout.wave_launch_url});
  } catch {
    return NextResponse.json({error:"Wave checkout is not configured correctly."},{status:503});
  }
}