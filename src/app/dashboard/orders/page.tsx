export const dynamic = "force-dynamic";
import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {OrdersManagement} from "@/components/orders-management";

export default async function OrdersPage(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect("/login");
  const {data:rows}=await supabase.from("orders")
    .select("id,order_number,customer_name,customer_phone,delivery_address,fulfillment_method,subtotal,delivery_fee,online_transaction_fee,commission_payer,total,currency,status,payment_status,created_at,cancellation_reason,cancelled_at,reservation_expires_at")
    .eq("owner_id",user.id).order("created_at",{ascending:false}).limit(200);
  const orders=rows??[];
  const ids=orders.map(order=>order.id);
  const [{data:items},{data:history}]=await Promise.all([
    ids.length?supabase.from("order_items").select("order_id,product_name,quantity,unit_price,line_total,variant_size,variant_color").in("order_id",ids):Promise.resolve({data:[]}),
    ids.length?supabase.from("order_status_history").select("order_id,previous_status,new_status,reason,created_at").in("order_id",ids).order("created_at",{ascending:true}):Promise.resolve({data:[]})
  ]);
  type OrderItem={order_id:string;product_name:string;quantity:number;unit_price:number;line_total:number;variant_size?:string|null;variant_color?:string|null};
  type History={order_id:string;previous_status:string|null;new_status:string;reason:string|null;created_at:string};
  const grouped=(items??[]).reduce<Record<string,OrderItem[]>>((acc,item)=>{(acc[item.order_id]??=[]).push(item);return acc;},{});
  const events=(history??[]).reduce<Record<string,History[]>>((acc,event)=>{(acc[event.order_id]??=[]).push(event);return acc;},{});
  const enriched=orders.map(order=>({...order,items:grouped[order.id]??[],history:events[order.id]??[]}));
  return <main className="min-h-screen bg-[#f6f8fc] px-4 py-6 text-slate-900 sm:px-6 sm:py-9">
    <div className="mx-auto max-w-5xl">
      <Link href="/dashboard" className="inline-flex min-h-10 items-center text-sm font-bold text-blue-700">← Dashboard</Link>
      <div className="mt-4 sm:mt-6"><p className="text-xs font-bold uppercase tracking-widest text-blue-700">STORE MANAGEMENT</p><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Orders</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Manage orders, contact customers, track every status change and print order summaries.</p></div>
      <OrdersManagement orders={enriched}/>
    </div>
  </main>;
}