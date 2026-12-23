import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

const keys=["website","instagram","facebook","tiktok","youtube","whatsapp"] as const;
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const body=await request.json().catch(()=>null);if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid social links."},{status:400});
 const socialLinks:Record<string,string>={};
 for(const key of keys){const value=typeof body[key]==="string"?body[key].trim():"";if(!value)continue;let parsed:URL;try{parsed=new URL(value);}catch{return NextResponse.json({error:"Enter a complete URL for "+key+"."},{status:400});}if(!["http:","https:"].includes(parsed.protocol))return NextResponse.json({error:"Social links must use http or https."},{status:400});socialLinks[key]=parsed.toString();}
 const {data:store}=await supabase.from("stores").select("id").eq("owner_id",user.id).maybeSingle();if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 const {error}=await supabase.from("stores").update({social_links:socialLinks}).eq("id",store.id).eq("owner_id",user.id);
 if(error){console.error("[store/social-links] save failed",error);return NextResponse.json({error:"Could not save social links. Please try again."},{status:500});}
 return NextResponse.json({ok:true,socialLinks});
}
