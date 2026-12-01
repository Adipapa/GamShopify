import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
const templates = {
 modern:{template:"modern",primaryColor:"#0755E8",accentColor:"#FF9F1C",backgroundColor:"#FFFFFF",fontStyle:"modern"},
 minimal:{template:"minimal",primaryColor:"#071746",accentColor:"#0755E8",backgroundColor:"#FFFFFF",fontStyle:"minimal"},
 classic:{template:"classic",primaryColor:"#0B2B66",accentColor:"#FF9F1C",backgroundColor:"#F8FAFC",fontStyle:"classic"},
 bold:{template:"bold",primaryColor:"#0755E8",accentColor:"#FF9F1C",backgroundColor:"#FFF7ED",fontStyle:"playful"}
} as const;
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const form=await request.formData();const storeId=String(form.get("storeId")??"");const template=String(form.get("template")??"");
 if(!/^[0-9a-f-]{36}$/i.test(storeId)||!(template in templates))return NextResponse.json({error:"Choose a valid store and template."},{status:400});
 const {data:store}=await supabase.from("stores").select("id,logo_url").eq("id",storeId).eq("owner_id",user.id).maybeSingle();
 if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 let logoUrl=store.logo_url;const file=form.get("logo");
 if(file instanceof File&&file.size>0){
  const allowed:Record<string,string>={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"};const ext=allowed[file.type];
  if(!ext)return NextResponse.json({error:"Upload a PNG, JPG or WebP logo."},{status:400});
  if(file.size>2*1024*1024)return NextResponse.json({error:"Logo must be 2 MB or smaller."},{status:400});
  const admin=createAdminClient();const path=user.id+"/"+storeId+"/logo."+ext;
  const {error:uploadError}=await admin.storage.from("store-logos").upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
  if(uploadError)return NextResponse.json({error:"Logo upload failed. Please try again."},{status:500});
  logoUrl=admin.storage.from("store-logos").getPublicUrl(path).data.publicUrl;
 }
 const {error}=await supabase.from("stores").update({theme:templates[template as keyof typeof templates],logo_url:logoUrl,setup_step:2,onboarding_step:"manage_products"}).eq("id",storeId).eq("owner_id",user.id);
 if(error)return NextResponse.json({error:"Could not save store branding."},{status:500});
 return NextResponse.json({ok:true,logoUrl});
}
