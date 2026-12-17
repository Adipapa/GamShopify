import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const body=await request.json().catch(()=>null);if(!body||typeof body!=="object")return NextResponse.json({error:"Invalid stock update."},{status:400});
 const {data:product}=await supabase.from("products").select("id,stock_quantity,attributes").eq("id",id).eq("owner_id",user.id).maybeSingle();
 if(!product)return NextResponse.json({error:"Product not found."},{status:404});
 const attrs=product.attributes&&typeof product.attributes==="object"?product.attributes as Record<string,unknown>:{};
 if(body.variantStock!==undefined){
  const map=body.variantStock;if(!map||typeof map!=="object"||Array.isArray(map))return NextResponse.json({error:"Invalid variant stock."},{status:400});
  const entries=Object.entries(map as Record<string,unknown>);
  const existingMap=attrs.stockByVariant&&typeof attrs.stockByVariant==="object"?attrs.stockByVariant as Record<string,unknown>:{};
  if(!entries.length||entries.length!==Object.keys(existingMap).length||Object.keys(existingMap).some(key=>!Object.prototype.hasOwnProperty.call(map,key))||entries.length>900||entries.some(([,value])=>!Number.isInteger(value)||Number(value)<0||Number(value)>10000000)||entries.reduce((sum,[,value])=>sum+Number(value),0)>10000000)return NextResponse.json({error:"Enter valid whole-number quantities for every variant."},{status:400});
  const total=entries.reduce((sum,[,value])=>sum+Number(value),0);
  const {error}=await supabase.from("products").update({stock_quantity:total,attributes:{...attrs,stockByVariant:Object.fromEntries(entries)}}).eq("id",id).eq("owner_id",user.id);
  if(error)return NextResponse.json({error:"Could not update variant stock."},{status:500});
  return NextResponse.json({ok:true,stockQuantity:total});
 }
 const quantity=body.stockQuantity;
 if(!Number.isInteger(quantity)||quantity<0||quantity>10000000)return NextResponse.json({error:"Enter a whole-number stock quantity from 0 to 10,000,000."},{status:400});
 const {error}=await supabase.from("products").update({stock_quantity:quantity,attributes:{...attrs,stockByVariant:null}}).eq("id",id).eq("owner_id",user.id);
 if(error)return NextResponse.json({error:"Could not update stock."},{status:500});
 return NextResponse.json({ok:true,stockQuantity:quantity});
}
