import { getAuthenticatedMerchant } from "@/lib/auth/merchant";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import SettingsManager from "./settings-manager";
export default async function SettingsPage(){
 const session=await getAuthenticatedMerchant();const store=session?.memberships.flatMap(m=>m.merchant.stores)[0];
 if(!store)return <div><h1 className="text-3xl font-bold">Settings</h1><p className="mt-3 text-slate-600">Create a store before configuring payment and delivery.</p><Link href="/merchant/onboarding" className="mt-5 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Create store</Link></div>;
 const connections=await prisma.paymentConnection.findMany({where:{storeId:store.id,provider:"WAVE",enabled:true},select:{id:true}});
 return <div><h1 className="text-3xl font-bold">Settings</h1><p className="mt-2 text-slate-500">Manage your Wave payment connection and delivery options.</p><SettingsManager storeId={store.id} waveConnected={connections.length>0}/></div>;
}