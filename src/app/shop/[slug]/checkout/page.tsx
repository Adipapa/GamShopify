export const dynamic="force-dynamic";
import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {CheckoutPage} from "@/components/checkout-page";
import {env} from "@/lib/env";
export default async function ShopCheckout({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{productId?:string;quantity?:string;size?:string;color?:string}>}){
 const {slug}=await params;const query=await searchParams;const supabase=await createClient();
 const {data:store}=await supabase.from("stores").select("id,owner_id,name,slug,currency,theme,accepting_orders,delivery_enabled,pickup_enabled").eq("slug",slug).eq("status","published").maybeSingle();if(!store)notFound();
 const admin=createAdminClient();
 // Match the same store-owner scope used by the merchant delivery settings and order API.
 const {data:deliveryZones,error:deliveryZonesError}=await admin.from("delivery_zones").select("id,name,charge,is_active").eq("store_id",store.id).eq("owner_id",store.owner_id).eq("is_active",true).order("name");
 if(deliveryZonesError)console.error("[checkout] Could not load active delivery areas",{storeId:store.id,code:deliveryZonesError.code,message:deliveryZonesError.message});
 const {data:products}=await supabase.from("products").select("id,name,slug,price,images,stock_quantity,attributes").eq("store_id",store.id).eq("is_active",true);
 const {data:paymentConnection}=await admin.from("payment_connections").select("status,metadata").eq("store_id",store.id).eq("owner_id",store.owner_id).eq("provider","modem_pay").maybeSingle();
 const paymentMetadata=(paymentConnection?.metadata??{}) as Record<string,unknown>;
 const paymentEnabled=!!env.MODEMPAY_SECRET_KEY&&paymentConnection?.status==="connected"&&typeof paymentMetadata.payout_account_number==="string"&&!!paymentMetadata.payout_account_number&&typeof paymentMetadata.settlement_network_code==="string";
 const product=query.productId?(products??[]).find(p=>p.id===query.productId):null;
 const buyNow=product?{productId:product.id,quantity:Math.max(1,Math.min(30,Number(query.quantity)||1)),...(query.size?{size:query.size}:{}),...(query.color?{color:query.color}:{})}:null;
 return <CheckoutPage store={store} products={products??[]} buyNow={buyNow} paymentEnabled={paymentEnabled} deliveryZones={deliveryZones??[]} deliveryEnabled={store.delivery_enabled} pickupEnabled={store.pickup_enabled} acceptingOrders={store.accepting_orders??true}/>;
}