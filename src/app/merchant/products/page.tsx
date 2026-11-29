import { getAuthenticatedMerchant } from "@/lib/auth/merchant";
import ProductManager from "./product-manager";
import Link from "next/link";

export default async function ProductsPage(){
  const session=await getAuthenticatedMerchant();
  const store=session?.memberships.flatMap(m=>m.merchant.stores)[0];
  if(!store)return <div><h1 className="text-3xl font-bold">Products</h1><p className="mt-3 text-slate-600">Create your store before adding products.</p><Link href="/merchant/onboarding" className="mt-5 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Create your store</Link></div>;
  return <div><h1 className="text-3xl font-bold">Products</h1><p className="mt-2 text-slate-500">Manage your catalogue, prices and stock for {store.name}.</p><div className="mt-7"><ProductManager storeId={store.id}/></div></div>;
}