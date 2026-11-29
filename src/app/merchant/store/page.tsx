import Link from "next/link";
import { getAuthenticatedMerchant } from "@/lib/auth/merchant";
import StoreManager from "./store-manager";
export default async function StorePage(){
 const session=await getAuthenticatedMerchant();const store=session?.memberships.flatMap(m=>m.merchant.stores)[0];
 if(!store)return <div><h1 className="text-3xl font-bold">My store</h1><p className="mt-3 text-slate-600">Create your online storefront to get started.</p><Link href="/merchant/onboarding" className="mt-5 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Create my store with AI</Link></div>;
 return <div><h1 className="text-3xl font-bold">My store</h1><p className="mt-2 text-slate-500">Manage your storefront and publishing status.</p><StoreManager store={{id:store.id,name:store.name,slug:store.slug,status:store.status,config:store.config}}/></div>;
}