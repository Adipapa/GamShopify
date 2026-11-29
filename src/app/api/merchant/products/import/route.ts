import { NextResponse } from "next/server";
import Papa from "papaparse";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";

const bodySchema=z.object({storeId:z.string().min(1),csv:z.string().min(1).max(5*1024*1024)});
export async function POST(request:Request){
 const parsed=bodySchema.safeParse(await request.json());
 if(!parsed.success)return NextResponse.json({error:"Upload a CSV file smaller than 5 MB."},{status:400});
 const access=await getMerchantStore(parsed.data.storeId);
 if(!access||!["OWNER","ADMIN","MANAGER"].includes(access.role))return NextResponse.json({error:"Store not found or access denied."},{status:404});
 const result=Papa.parse<Record<string,string>>(parsed.data.csv,{header:true,skipEmptyLines:true,transformHeader:h=>h.trim().toLowerCase()});
 if(result.errors.length)return NextResponse.json({error:"Could not read the CSV. Check the header row and file format."},{status:400});
 if(result.data.length>500)return NextResponse.json({error:"Import is limited to 500 products per upload."},{status:413});
 const rows=result.data;const data=[];
 for(let i=0;i<rows.length;i++){
  const row=rows[i];const name=(row.name??"").trim();if(!name)continue;
  const priceText=(row.price??"").trim();const price=priceText===""?null:Number(priceText);
  const stockText=(row.stock??"").trim();const stock=stockText===""?null:Number(stockText);
  if(price!==null&&(!Number.isFinite(price)||price<0))continue;
  if(stock!==null&&(!Number.isInteger(stock)||stock<0))continue;
  const imageUrl=(row.imageurl??row.image_url??"").trim();
  if(imageUrl&&!/^https?:\/\//i.test(imageUrl))continue;
  const base=name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"product";
  data.push({storeId:access.store.id,name,slug:`${base}-${Date.now().toString(36)}-${i}`,description:(row.description??"").trim()||null,price,currency:access.store.currency,stock,sku:(row.sku??"").trim()||null,imageUrl:imageUrl||null,status:"DRAFT" as const});
 }
 if(!data.length)return NextResponse.json({error:"No valid products found. Required column: name. Optional: description, price, stock, sku, imageUrl."},{status:400});
 const inserted=await prisma.product.createMany({data});
 return NextResponse.json({imported:inserted.count,skipped:rows.length-inserted.count,message:`${inserted.count} products imported as drafts. Review prices and details before publishing.`},{status:201});
}