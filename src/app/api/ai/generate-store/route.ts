import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Prisma } from "@prisma/client";
import { storeDraftSchema } from "@/lib/ai/store-schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export const runtime="nodejs";
export async function POST(request:Request){
 try{
  const supabase=await createSupabaseServerClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Log in to use AI Store Studio."},{status:401});
  const used=await prisma.aiGeneration.count({where:{userId:user.id,createdAt:{gte:new Date(Date.now()-24*60*60*1000)}}});
  if(used>=30)return NextResponse.json({error:"Daily AI draft limit reached. Try again tomorrow."},{status:429});
  const apiKey=process.env.GEMINI_API_KEY;
  if(!apiKey)return NextResponse.json({error:"AI generation is not configured yet."},{status:503});
  const body=await request.json();const prompt=typeof body.prompt==="string"?body.prompt.trim():"";
  if(prompt.length<12||prompt.length>4000)return NextResponse.json({error:"Describe your business in 12–4,000 characters."},{status:400});
  const genAI=new GoogleGenerativeAI(apiKey);
  const model=genAI.getGenerativeModel({model:process.env.GEMINI_MODEL??"gemini-2.5-flash",generationConfig:{responseMimeType:"application/json",temperature:0.4}});
  const result=await model.generateContent([
   "Create a store draft from the merchant description. Return only JSON matching this structure: storeName, tagline, description, category, currency, theme {style,primaryColor,backgroundColor}, sections [{type,title,body,enabled}], products [{name,description,price,currency,imagePrompt}]. Allowed section types: hero, featured-products, about, benefits, testimonials, contact, announcement. Use GMD unless another currency is explicitly stated. Never invent product prices, stock, phone numbers, addresses, payment details, testimonials, or factual business claims. Use null for unknown prices. Products may be empty if none were supplied. Keep all copy concise. Merchant description:",
   prompt
  ]);
  const parsed=storeDraftSchema.safeParse(JSON.parse(result.response.text()));
  if(!parsed.success)return NextResponse.json({error:"AI returned an invalid store draft. Please try a clearer description."},{status:422});
  await prisma.aiGeneration.create({data:{userId:user.id,prompt,output:parsed.data as Prisma.InputJsonValue,status:"COMPLETED"}});
  return NextResponse.json({draft:parsed.data});
 }catch{return NextResponse.json({error:"Store generation failed. Please try again."},{status:500});}
}