import { prisma } from "@/lib/prisma";
export const dynamic="force-dynamic";
export default async function AdminPage(){
 const [merchants,stores,activeStores,orders,trialing,paidOrders]=await Promise.all([
  prisma.merchant.count(),prisma.store.count(),prisma.store.count({where:{status:"ACTIVE"}}),prisma.order.count(),prisma.subscription.count({where:{status:"TRIALING"}}),prisma.order.count({where:{paymentStatus:"PAID"}})
 ]);
 const metrics=[["Merchants",merchants],["Stores",stores],["Published stores",activeStores],["Orders",orders],["14-day trials",trialing],["Paid orders",paidOrders]];
 return <div><p className="text-sm font-semibold text-blue-600">PLATFORM OPERATIONS</p><h1 className="mt-2 text-3xl font-bold">Admin overview</h1><p className="mt-2 text-slate-500">Monitor the GamShopify platform at a glance.</p><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{metrics.map(([label,value])=><div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></div>)}</div><div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-bold text-amber-900">Launch controls still required</h2><p className="mt-2 text-sm leading-6 text-amber-800">Configure billing plans and a platform subscription collection method. Verify Wave merchant onboarding, payment webhooks, domain routing, backups and tenant isolation before accepting live merchants.</p></div></div>;
}