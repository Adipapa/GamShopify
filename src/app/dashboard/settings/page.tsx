export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CreditCard, Truck, ShoppingBag, Receipt, ShieldCheck, Star, MessageSquareWarning, Boxes, Palette, Share2 } from "lucide-react";

const settings = [
  { href: "/dashboard/settings/payments", title: "Payments", description: "Connect Modem Pay and manage your payout details.", icon: CreditCard },
  { href: "/dashboard/settings/social", title: "Social media links", description: "Add your website, Instagram, Facebook, TikTok, YouTube and WhatsApp.", icon: Share2 },
  { href: "/dashboard/appearance", title: "Store appearance", description: "Choose your storefront template, logo and brand colours.", icon: Palette },
  { href: "/dashboard/settings/delivery", title: "Delivery", description: "Set delivery areas, charges and pickup availability.", icon: Truck },
  { href: "/dashboard/settings/orders", title: "Order settings", description: "Pause new orders or manage delivery and pickup options.", icon: ShoppingBag },
  { href: "/dashboard/billing", title: "Billing", description: "Review your Vendora plan and subscription.", icon: Receipt },
  { href: "/dashboard/inventory", title: "Inventory", description: "Review stock levels and low-stock products.", icon: Boxes },
  { href: "/dashboard/verification", title: "Business verification", description: "Apply for a Verified Business badge.", icon: ShieldCheck },
  { href: "/dashboard/reviews", title: "Customer reviews", description: "Manage ratings and customer feedback.", icon: Star },
  { href: "/dashboard/complaints", title: "Complaints and disputes", description: "Respond to customer concerns.", icon: MessageSquareWarning }
];

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <main className="min-h-screen bg-[#f5f7fb] px-4 py-6 text-slate-900 sm:px-6 sm:py-10">
    <div className="mx-auto max-w-6xl">
      <Link href="/dashboard" className="text-sm font-bold text-blue-700">← Dashboard</Link>
      <p className="mt-7 text-xs font-black uppercase tracking-widest text-blue-700">Merchant workspace</p>
      <h1 className="mt-2 text-3xl font-black">Settings</h1>
      <p className="mt-2 text-sm text-slate-500">Manage payments, delivery and the other parts of running your store.</p>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {settings.map(({ href, title, description, icon: Icon }) => <Link key={href} href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={19}/></span>
          <h2 className="mt-4 text-base font-black">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
          <span className="mt-4 inline-block text-xs font-bold text-blue-700">Manage →</span>
        </Link>)}
      </div>
    </div>
  </main>;
}
