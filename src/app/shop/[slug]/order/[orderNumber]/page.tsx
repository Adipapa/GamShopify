import {notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {OrderConfirmation} from "@/components/order-confirmation";
export const dynamic="force-dynamic";
export default async function Confirmation({params,searchParams}:{params:Promise<{slug:string;orderNumber:string}>;searchParams:Promise<{key?:string}>}){
 const {slug,orderNumber}=await params;const {key}=await searchParams;if(!key||!/^[a-f0-9]{64}$/i.test(key))notFound();
 const supabase=await createClient();const {data:store}=await supabase.from("stores").select("id").eq("slug",slug).eq("status","published").maybeSingle();if(!store)notFound();
 return <OrderConfirmation slug={slug} orderNumber={orderNumber} token={key}/>;
}