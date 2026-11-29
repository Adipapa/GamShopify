import {NextResponse} from "next/server";
import {GoogleGenAI} from "@google/genai";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const schema=z.object({storeId:z.string().uuid(),prompt:z.string().trim().min(12).max(1200)});

export async function POST(request:Request){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Describe the product image in 12–1,200 characters."},{status:400});
 const {storeId,prompt}=parsed.data;
 const {data:store}=await supabase.from("stores").select("id").eq("id",storeId).eq("owner_id",user.id).maybeSingle();
 if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 const since=new Date(Date.now()-24*60*60*1000).toISOString();
 const {count,error:countError}=await supabase.from("ai_generations").select("id",{count:"exact",head:true}).eq("owner_id",user.id).gte("created_at",since);
 if(countError)return NextResponse.json({error:"Could not verify image generation quota."},{status:500});
 if((count??0)>=10)return NextResponse.json({error:"Daily image generation limit reached. Try again tomorrow."},{status:429});
 const apiKey=process.env.GEMINI_API_KEY;
 if(!apiKey)return NextResponse.json({error:"Gemini image generation is not configured."},{status:503});
 let uploadedPath:string|undefined;
 try{
  const ai=new GoogleGenAI({apiKey});
  const response=await ai.models.generateContent({
   model:process.env.GEMINI_IMAGE_MODEL??"gemini-nano-banana-2.1",
   contents:"Create a clean, professional e-commerce product photograph. Product concept: "+prompt+". Use a neutral studio background, accurate realistic materials, no text, no logos, no watermarks, and a square composition suitable for a product listing.",
   config:{responseModalities:["TEXT","IMAGE"]}
  });
  const parts=response.candidates?.[0]?.content?.parts??[];
  const imagePart=parts.find(part=>part.inlineData?.data);
  if(!imagePart?.inlineData?.data)return NextResponse.json({error:"The image model did not return an image. Try a more specific prompt."},{status:502});
  const mime=imagePart.inlineData.mimeType??"image/png";
  const extension=mime==="image/jpeg"?"jpg":mime==="image/webp"?"webp":mime==="image/png"?"png":null;
  if(!extension)return NextResponse.json({error:"Unsupported generated image format."},{status:502});
  const bytes=Buffer.from(imagePart.inlineData.data,"base64");
  if(bytes.length>5*1024*1024)return NextResponse.json({error:"Generated image is too large."},{status:413});
  const admin=createAdminClient();
  uploadedPath=user.id+"/"+storeId+"/"+crypto.randomUUID()+"."+extension;
  const uploaded=await admin.storage.from("store-media").upload(uploadedPath,bytes,{contentType:mime,upsert:false});
  if(uploaded.error)throw uploaded.error;
  const imageUrl=admin.storage.from("store-media").getPublicUrl(uploadedPath).data.publicUrl;
  const {error:recordError}=await supabase.from("ai_generations").insert({owner_id:user.id,store_id:storeId,prompt,output:{imageUrl},status:"image_completed"});
  if(recordError){await admin.storage.from("store-media").remove([uploadedPath]);uploadedPath=undefined;throw recordError;}
  return NextResponse.json({imageUrl,description:parts.find(part=>part.text)?.text??""},{status:201});
 }catch{
  if(uploadedPath){const admin=createAdminClient();await admin.storage.from("store-media").remove([uploadedPath]);}
  return NextResponse.json({error:"Image generation failed. Check Gemini quota and Supabase Storage configuration."},{status:502});
 }
}
