import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({storeId:z.string().uuid(),customerName:z.string().trim().min(2).max(100),customerPhone:z.string().trim().min(6).max(30),address:z.string().max(500).optional().default(""),fulfillmentMethod:z.enum(["delivery","pickup"]),items:z.array(z.object({productId:z.string().uuid(),quantity:z.number().int().min(1).max(30)})).min(1).max(30)});
export async function POST(request:Request) {
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Check your contact details and cart."},{status:400});
 try {
  const db=createAdminClient();const input=parsed.data;
  const {data:store}=await db.from("stores").select("id,owner_id,currency").eq("id",input.storeId).eq("status","published").maybeSingle();if(!store)return NextResponse.json({error:"This store is not accepting orders."},{status:404});
  if(input.fulfillmentMethod==="delivery"&&!input.address.trim())return NextResponse.json({error:"Enter your delivery address."},{status:400});
  const ids=input.items.map(i=>i.productId);if(new Set(ids).size!==ids.length)return NextResponse.json({error:"Invalid cart items."},{status:400});
  const {data:products}=await db.from("products").select("id,name,price,stock_quantity,track_inventory,is_active").eq("store_id",store.id).in("id",ids).eq("is_active",true);
  if(!products||products.length!==ids.length)return NextResponse.json({error:"One or more products are no longer available."},{status:400});
  const lines=input.items.map(item=>{const p=products.find(x=>x.id===item.productId)!;if(p.track_inventory&&p.stock_quantity<item.quantity)throw new Error("Not enough stock for "+p.name+".");return {product_id:p.id,product_name:p.name,quantity:item.quantity,unit_price:Number(p.price),line_total:Number(p.price)*item.quantity};});
  const subtotal=lines.reduce((n,l)=>n+l.line_total,0);const orderNumber="GS-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomUUID().slice(0,4).toUpperCase();
  const {data:customer}=await db.from("customers").insert({owner_id:store.owner_id,store_id:store.id,name:input.customerName,phone:input.customerPhone}).select("id").single();
  const {data:order,error}=await db.from("orders").insert({owner_id:store.owner_id,store_id:store.id,customer_id:customer?.id??null,order_number:orderNumber,customer_name:input.customerName,customer_phone:input.customerPhone,delivery_address:input.address,fulfillment_method:input.fulfillmentMethod,subtotal,delivery_fee:0,total:subtotal,currency:store.currency,status:"pending",payment_status:"unpaid"}).select("id").single();
  if(error||!order)return NextResponse.json({error:"Could not create your order. Please try again."},{status:500});
  const {error:itemError}=await db.from("order_items").insert(lines.map(l=>({order_id:order.id,...l})));
  if(itemError){await db.from("orders").delete().eq("id",order.id);return NextResponse.json({error:"Could not save order items."},{status:500});}
  return NextResponse.json({ok:true,orderNumber},{status:201});
 } catch(error) {return NextResponse.json({error:error instanceof Error?error.message:"Order could not be placed."},{status:400});}
}