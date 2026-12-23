import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";

const templates = {
 impact:{template:"impact",primaryColor:"#111111",accentColor:"#E8FF3B",backgroundColor:"#F5F5F2",fontStyle:"display"},
 "clean-commerce":{template:"clean-commerce",primaryColor:"#193A35",accentColor:"#B6D9C8",backgroundColor:"#F7FAF8",fontStyle:"clean"},
 lifestyle:{template:"lifestyle",primaryColor:"#263B32",accentColor:"#D7A76D",backgroundColor:"#F3F0E8",fontStyle:"editorial"},
 electric:{template:"electric",primaryColor:"#3513A6",accentColor:"#FF6B35",backgroundColor:"#F7F3FF",fontStyle:"display"}
} as const;

export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const form=await request.formData();const storeId=String(form.get("storeId")??"");const template=String(form.get("template")??"");
 const colorPattern=/^#[0-9a-fA-F]{6}$/;
 const primaryColor=String(form.get("primaryColor")??templates[template as keyof typeof templates]?.primaryColor??"");
 const accentColor=String(form.get("accentColor")??templates[template as keyof typeof templates]?.accentColor??"");
 const backgroundColor=String(form.get("backgroundColor")??templates[template as keyof typeof templates]?.backgroundColor??"");\n if(template==="electric"){\n  primaryColor=templates.electric.primaryColor;\n  accentColor=templates.electric.accentColor;\n  backgroundColor=templates.electric.backgroundColor;\n }
 if(!/^[0-9a-f-]{36}$/i.test(storeId)||!(template in templates)||![primaryColor,accentColor,backgroundColor].every(color=>colorPattern.test(color)))return NextResponse.json({error:"Choose a valid template and brand colours."},{status:400});
 const {data:store}=await supabase.from("stores").select("id,logo_url").eq("id",storeId).eq("owner_id",user.id).maybeSingle();
 if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 if(template!=="electric"){
  const admin=createAdminClient();
  const {data:entitlement}=await admin.from("store_template_purchases").select("id").eq("store_id",storeId).eq("owner_id",user.id).eq("template_id",template).eq("status","paid").maybeSingle();
  if(!entitlement)return NextResponse.json({error:"Unlock this premium template with a one-time D250 payment before applying it."},{status:402});
 }
 let logoUrl=store.logo_url;const file=form.get("logo");
 if(file instanceof File&&file.size>0){
  const allowed:Record<string,string>={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"};const ext=allowed[file.type];
  if(!ext)return NextResponse.json({error:"Upload a PNG, JPG or WebP logo."},{status:400});
  if(file.size>2*1024*1024)return NextResponse.json({error:"Logo must be 2 MB or smaller."},{status:400});
  const admin=createAdminClient();const path=user.id+"/"+storeId+"/logo."+ext;
  const {error:uploadError}=await admin.storage.from("store-logos").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
  if(uploadError)return NextResponse.json({error:"Logo upload failed. Please try again."},{status:500});
  logoUrl=admin.storage.from("store-logos").getPublicUrl(path).data.publicUrl+"?v="+Date.now();
 }
 const selectedTheme=templates[template as keyof typeof templates];
 const theme={...selectedTheme,primaryColor,accentColor,backgroundColor};
 const {error}=await supabase.from("stores").update({theme,logo_url:logoUrl,setup_step:2,onboarding_step:"manage_products"}).eq("id",storeId).eq("owner_id",user.id);
 if(error)return NextResponse.json({error:"Could not save store branding."},{status:500});
 return NextResponse.json({ok:true,logoUrl,template});
}
