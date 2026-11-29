import { getAuthenticatedMerchant } from "@/lib/auth/merchant";
import Link from "next/link";
import OrderManager from "./order-manager";
export default async function OrdersPage(){
 const session=await getAuthenticatedMerchant();const store=session?.memberships.flatMap(m=>m.merchant.stores)[0];
 if(!store)return <div><h1 className="text-3xl font-bold">Orders</h1><p className="mt-3 text-slate-600">Create your store before receiving orders.</p><Link href="/merchant/onboarding" className="mt-5 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Create your store</Link></div>;
 return <div><h1 className="text-3xl font-bold">Orders</h1><p className="mt-2 text-slate-500">View new orders and update fulfilment for {store.name}.</p><OrderManager storeId={store.id}/></div>;
}