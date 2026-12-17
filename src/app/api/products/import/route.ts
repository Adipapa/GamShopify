import {NextResponse} from "next/server";import {createClient} from "@/lib/supabase/server";import {parseCsv} from "@/lib/csv";import {slugify} from "@/lib/utils";
export async function POST(request:Request){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const form=await request.formData();const storeId=String(form.get("storeId")??"");const file=form.get("file");
 if(!(file instanceof File)||file.size===0||file.size>2*1024*1024)return NextResponse.json({error:"Choose a CSV file under 2 MB."},{status:400});
 if(!file.name.toLowerCase().endsWith(".csv"))return NextResponse.json({error:"Upload a .csv file."},{status:400});
 const {data:store}=await supabase.from("stores").select("id").eq("id",storeId).eq("owner_id",user.id).maybeSingle();if(!store)return NextResponse.json({error:"Store not found."},{status:404});
 try{
  const rows=parseCsv(await file.text());if(rows.length<2)return NextResponse.json({error:"The CSV has no product rows."},{status:400});
  const headers=rows[0].map(h=>h.toLowerCase().replace(/\s+/g,"_"));const nameIndex=headers.indexOf("name");const priceIndex=headers.indexOf("price");if(nameIndex<0||priceIndex<0)return NextResponse.json({error:"CSV must include name and price columns."},{status:400});
  if(rows.length>501)return NextResponse.json({error:"Import up to 500 products at a time."},{status:400});
  const {data:subscription}=await supabase.from("subscriptions").select("plan_code").eq("owner_id",user.id).maybeSingle();const {data:plan}=await supabase.from("subscription_plans").select("features").eq("code",subscription?.plan_code??"standard").eq("is_active",true).maybeSingle();const productLimit=Number((plan?.features as Record<string,unknown>|null)?.product_limit??500);const {count:existingProducts}=await supabase.from("products").select("id",{count:"exact",head:true}).eq("owner_id",user.id);if((existingProducts??0)+rows.length-1>productLimit)return NextResponse.json({error:"This import would exceed your plan limit of "+productLimit+" products. You currently have "+(existingProducts??0)+"."},{status:403});
  const stockIndex=headers.indexOf("stock");const descIndex=headers.indexOf("description");const skuIndex=headers.indexOf("sku");
  const records=rows.slice(1).map((row,i)=>{const name=(row[nameIndex]??"").trim();const price=Number(row[priceIndex]);const stock=stockIndex<0?0:Number(row[stockIndex]||0);if(!name||name.length>120||!Number.isFinite(price)||price<0||!Number.isInteger(stock)||stock<0)throw new Error("Invalid product data on CSV row "+(i+2)+".");return {owner_id:user.id,store_id:storeId,name,slug:(slugify(name)||"product")+"-"+crypto.randomUUID().slice(0,6),price,stock_quantity:stock,description:descIndex<0?null:(row[descIndex]??"").slice(0,1000)||null,sku:skuIndex<0?null:(row[skuIndex]??"").slice(0,80)||null};});
  const {error}=await supabase.from("products").insert(records);if(error)return NextResponse.json({error:"Could not import products. Check for invalid or duplicate values."},{status:400});
  return NextResponse.json({ok:true,imported:records.length});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not read CSV."},{status:400});}
}