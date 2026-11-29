import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";

export const runtime="nodejs";
const schema=z.object({storeId:z.string().min(1),prompt:z.string().trim().min(12).max(1200)});

export async function POST(request:Request){
 const parsed=schema.safeParse(await request.json());
 if(!parsed.success)return NextResponse.json({error:"Describe the image in 12–1,200 characters."},{status:400});
 const access=await getMerchantStore(parsed.data.storeId);
 if(!access)return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const used=await prisma.aiGeneration.count({where:{merchantId:access.merchant.id,createdAt:{gte:new Date(Date.now()-24*60*60*1000)}}});
 if(used>=10)return NextResponse.json({error:"Daily image generation limit reached. Try again tomorrow."},{status:429});
 const apiKey=process.env.GEMINI_API_KEY;
 const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!apiKey||!supabaseUrl||!serviceKey)return NextResponse.json({error:"Image generation or storage is not configured."},{status:503});
 try{
  const ai=new GoogleGenAI({apiKey});
  const response=await ai.models.generateContent({
   model:process.env.GEMINI_IMAGE_MODEL??"gemini-2.5-flash-image",
   contents:`Create a clean, professional e-commerce product photograph. Product concept: ${parsed.data.prompt}. Use a neutral studio background, accurate realistic materials, no text, no logos, no watermarks, and a square composition suitable for a product listing.`,
   config:{responseModalities:["TEXT","IMAGE"]}
  });
  const parts=response.candidates?.[0]?.content?.parts??[];
  const imagePart=parts.find(part=>part.inlineData?.data);
  if(!imagePart?.inlineData?.data)return NextResponse.json({error:"The image model did not return an image. Try a more specific prompt."},{status:502});
  const mime=imagePart.inlineData.mimeType??"image/png";
  if(!["image/png","image/jpeg","image/webp"].includes(mime))return NextResponse.json({error:"Unsupported generated image format."},{status:502});
  const bytes=Buffer.from(imagePart.inlineData.data,"base64");
  if(bytes.length>5*1024*1024)return NextResponse.json({error:"Generated image is too large."},{status:413});
  const admin=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const bucket="gamshopify-products";
  const existing=await admin.storage.getBucket(bucket);
  if(existing.error) {
   const created=await admin.storage.createBucket(bucket,{public:true,fileSizeLimit:5*1024*1024,allowedMimeTypes:["image/png","image/jpeg","image/webp"]});
   if(created.error&& !created.error.message.toLowerCase().includes("already"))throw created.error;
  }
  const extension=mime==="image/jpeg"?"jpg":mime==="image/webp"?"webp":"png";
  const path=`${access.merchant.id}/${access.store.id}/${crypto.randomUUID()}.${extension}`;
  const uploaded=await admin.storage.from(bucket).upload(path,bytes,{contentType:mime,upsert:false});
  if(uploaded.error)throw uploaded.error;
  const {data}=admin.storage.from(bucket).getPublicUrl(path);
  await prisma.aiGeneration.create({data:{merchantId:access.merchant.id,userId:access.user.authId,storeId:access.store.id,prompt:parsed.data.prompt,output:{imageUrl:data.publicUrl} as Prisma.InputJsonValue,status:"IMAGE_COMPLETED"}});
  return NextResponse.json({imageUrl:data.publicUrl,description:parts.find(p=>p.text)?.text??""},{status:201});
 }catch{
  return NextResponse.json({error:"Image generation failed. Check Gemini quota and Supabase Storage configuration."},{status:502});
 }
}