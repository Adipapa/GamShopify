import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/payments/crypto";

function verify(raw:string,header:string,secret:string) {
  const parts=Object.fromEntries(header.split(",").map(p=>p.trim().split("=") as [string,string]));
  const timestamp=Number(parts.t);
  if(!timestamp||Math.abs(Date.now()/1000-timestamp)>300||!parts.v1)return false;
  const expected=createHmac("sha256",secret).update(String(timestamp)+raw).digest("hex");
  const a=Buffer.from(expected,"hex"),b=Buffer.from(parts.v1,"hex");
  return a.length===b.length&&timingSafeEqual(a,b);
}

export async function POST(request:Request) {
  const raw=await request.text();const signature=request.headers.get("wave-signature");
  if(!signature)return NextResponse.json({error:"Missing signature."},{status:401});
  let event:{id?:string;type?:string;data?:{id?:string;payment_status?:string;transaction_id?:string;client_reference?:string}};
  try{event=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid JSON."},{status:400});}
  if(!event.id||!event.data?.id)return NextResponse.json({received:true});
  const payment=await prisma.payment.findFirst({where:{provider:"WAVE",providerReference:event.data.id},include:{order:{include:{store:{include:{paymentConnections:true}}}}}});
  if(!payment)return NextResponse.json({received:true});
  const connection=payment.order.store.paymentConnections.find(p=>p.provider==="WAVE"&&p.enabled);
  if(!connection?.encryptedCredentials)return NextResponse.json({error:"Webhook configuration unavailable."},{status:401});
  try {
    const credentials=JSON.parse(decryptSecret(connection.encryptedCredentials)) as {webhookSecret:string};
    if(!verify(raw,signature,credentials.webhookSecret))return NextResponse.json({error:"Invalid signature."},{status:401});
    if(event.type==="checkout.session.completed"&&event.data.payment_status==="succeeded"){
      await prisma.$transaction([
        prisma.payment.update({where:{id:payment.id},data:{status:"PAID",rawStatus:event.type,providerReference:event.data.id}}),
        prisma.order.update({where:{id:payment.orderId},data:{paymentStatus:"PAID",status:"CONFIRMED"}})
      ]);
    } else if(event.type==="checkout.session.payment_failed"){
      await prisma.payment.update({where:{id:payment.id},data:{status:"FAILED",rawStatus:event.type}});
      await prisma.order.update({where:{id:payment.orderId},data:{paymentStatus:"FAILED"}});
    }
    return NextResponse.json({received:true});
  }catch{return NextResponse.json({error:"Webhook verification failed."},{status:401});}
}