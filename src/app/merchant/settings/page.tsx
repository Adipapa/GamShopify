import { getAuthenticatedMerchant } from "@/lib/auth/merchant";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import SettingsManager from "./settings-manager";
export default async function SettingsPage(){
 const session=await getAuthenticatedMerchant();const store=session?.memberships.flatMap(m=>m.merchant.stores)[0];
 if(!store)return <div><h1 className="text-3xl font-bold">Settings</h1><p className="mt-3 text-slate-600">Create a store before configuring payment and delivery.</p><Link href="/merchant/onboarding" className="mt-5 inline-block rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Create store</Link></div>;
 const membership=session?.memberships.find(m=>m.merchant.stores.some(s=>s.id===store.id));
 const subscription=membership?.merchant.subscription;
 const connections=await prisma.paymentConnection.findMany({where:{storeId:store.id,provider:"WAVE",enabled:true},select:{id:true}});
 return <div><h1 className="text-3xl font-bold">Settings</h1><p className="mt-2 text-slate-500">Manage your subscription, Wave payment connection and delivery options.</p>
  {subscription&&<section className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5"><p className="text-xs font-bold uppercase tracking-wider text-blue-700">Subscription</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-blue-950">14-day trial · {subscription.status.replaceAll("_"," ")}</h2><p className="mt-1 text-sm text-blue-800">Trial ends {subscription.trialEndsAt.toLocaleDateString()} · Monthly plan: {subscription.planCode}</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-700">Monthly billing</span></div><p className="mt-3 text-xs leading-5 text-blue-800">Plan pricing and renewal checkout will be enabled after platform billing is configured.</p></section>}
  <SettingsManager storeId={store.id} waveConnected={connections.length>0}/>
 </div>;
}