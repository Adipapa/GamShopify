import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({storeId:z.string().uuid(),name:z.string().trim().min(1).max(120),description:z.string().max(5000).optional().default(""),category:z.string().trim().max(80).optional().default(""),price:z.coerce.number().finite().min(0).max(999999999),stockQuantity:z.coerce.number().int().min(0).max(10000000),isActive:z.enum(["true","false"]).transform(value=>value==="true"),sizes:z.array(z.string().trim().min(1).max(40)).max(30),colors:z.array(z.string().trim().min(1).max(40)).max(30),existingImages:z.array(z.string().url()).max(5)});
const allowed=new Map([["image/jpeg","jpg"],["image/png","png"],["image/webp","webp"],["image/avif","avif"]]);
export async function PUT(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const {data:product}=await supabase.from("products").select("id,store_id,images,attributes").eq("id",id).eq("owner_id",user.id).maybeSingle();if(!product)return NextResponse.json({error:"Product not found"},{status:404});
 const form=await request.formData();let sizes:unknown=[];let colors:unknown=[];let existingImages:unknown=[];let variantStock:unknown={};
 try{sizes=JSON.parse(String(form.get("sizes")??"[]"));colors=JSON.parse(String(form.get("colors")??"[]"));existingImages=JSON.parse(String(form.get("existingImages")??"[]"));variantStock=JSON.parse(String(form.get("variantStock")??"{}"));}catch{return NextResponse.json({error:"Invalid sizes or photo selection."},{status:400});}
 const input=schema.safeParse({storeId:form.get("storeId"),name:form.get("name"),description:form.get("description")??"",category:form.get("category")??"",price:form.get("price"),stockQuantity:form.get("stockQuantity"),isActive:form.get("isActive"),sizes,colors,existingImages});
 if(!variantStock||typeof variantStock!=="object"||Array.isArray(variantStock)||Object.values(variantStock as Record<string,unknown>).some(value=>!Number.isInteger(value)||Number(value)<0||Number(value)>10000000))return NextResponse.json({error:"Check each variant stock quantity."},{status:400});
 if(!input.success){const issue=input.error.issues[0];const field=issue?.path.length?String(issue.path[0]):"product";const labels:Record<string,string>={storeId:"Store",name:"Product name",description:"Description",category:"Category",price:"Price",stockQuantity:"Stock quantity",isActive:"Visibility",sizes:"Sizes",colors:"Colours",existingImages:"Product photos"};return NextResponse.json({error:(labels[field]??"Product details")+": "+(issue?.message??"Please check this field.")},{status:400});}if(input.data.storeId!==product.store_id)return NextResponse.json({error:"This product belongs to a different store. Refresh and try again."},{status:400});
 const admin=createAdminClient();
 const {data:latestModeration}=await admin.from("audit_logs").select("action").eq("target_type","product").eq("target_id",id).in("action",["admin.product.hidden","admin.product.restored"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
 if(latestModeration?.action==="admin.product.hidden"&&input.data.isActive)return NextResponse.json({error:"This listing has been hidden by Vendora moderation. Contact Vendora support if you believe this was a mistake."},{status:403});
 const files=form.getAll("images").filter((file):file is File=>file instanceof File&&file.size>0);
 if(input.data.existingImages.length+files.length>5)return NextResponse.json({error:"Keep the product gallery to five photos or fewer."},{status:400});
 if(files.some(file=>!allowed.has(file.type)||file.size>5*1024*1024))return NextResponse.json({error:"Use JPG, PNG, WebP or AVIF images up to 5 MB each."},{status:400});
 const newUrls:string[]=[];const uploadedPaths:string[]=[];
 for(const file of files){const ext=allowed.get(file.type)!;const path=user.id+"/"+product.store_id+"/"+crypto.randomUUID()+"."+ext;const {error}=await admin.storage.from("store-media").upload(path,Buffer.from(await file.arrayBuffer()),{contentType:file.type,upsert:false});if(error){if(uploadedPaths.length)await admin.storage.from("store-media").remove(uploadedPaths);return NextResponse.json({error:"Could not upload product image."},{status:500});}uploadedPaths.push(path);newUrls.push(admin.storage.from("store-media").getPublicUrl(path).data.publicUrl);}
 const images=[...input.data.existingImages,...newUrls];const cleanVariantStock=variantStock as Record<string,number>;
 const expectedVariantKeys=(input.data.sizes.length?input.data.sizes:[null]).flatMap(size=>(input.data.colors.length?input.data.colors:[null]).map(color=>(size??"~")+"|"+(color??"~")));
 if(Object.keys(cleanVariantStock).length&&(Object.keys(cleanVariantStock).length!==expectedVariantKeys.length||expectedVariantKeys.some(key=>!Object.prototype.hasOwnProperty.call(cleanVariantStock,key))||Object.values(cleanVariantStock).reduce((sum,value)=>sum+value,0)>10000000))return NextResponse.json({error:"Variant stock must match every available size and colour combination, with a total of 10,000,000 or less."},{status:400});
 const stockQuantity=Object.keys(cleanVariantStock).length?Object.values(cleanVariantStock).reduce((sum,value)=>sum+value,0):input.data.stockQuantity;
 const {error}=await supabase.from("products").update({name:input.data.name,description:input.data.description||null,price:input.data.price,stock_quantity:stockQuantity,is_active:input.data.isActive,images,attributes:{...(product.attributes&&typeof product.attributes==="object"?product.attributes as Record<string,unknown>:{}),sizes:input.data.sizes,colors:input.data.colors,category:input.data.category||null,...(Object.keys(cleanVariantStock).length?{stockByVariant:cleanVariantStock}:{stockByVariant:null})}}).eq("id",id).eq("owner_id",user.id);
 if(error){if(uploadedPaths.length)await admin.storage.from("store-media").remove(uploadedPaths);return NextResponse.json({error:"Could not update product."},{status:500});}
 return NextResponse.json({ok:true});
}

export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const {data:product}=await supabase.from("products").select("id,store_id,images").eq("id",id).eq("owner_id",user.id).maybeSingle();
 if(!product)return NextResponse.json({error:"Product not found"},{status:404});
 const {error}=await supabase.from("products").delete().eq("id",id).eq("owner_id",user.id);
 if(error)return NextResponse.json({error:"Could not delete product. It may be linked to existing orders."},{status:409});
 const urls=Array.isArray(product.images)?product.images.filter((value):value is string=>typeof value==="string"):[];
 const paths=urls.flatMap(url=>{try{const pathname=new URL(url).pathname;const marker="/storage/v1/object/public/store-media/";const index=pathname.indexOf(marker);return index>=0?[decodeURIComponent(pathname.slice(index+marker.length))]:[];}catch{return [];}});
 if(paths.length)await createAdminClient().storage.from("store-media").remove(paths);
 return NextResponse.json({ok:true});
}
