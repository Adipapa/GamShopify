"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Home,ShoppingBag,Package,Palette,Star,Boxes,MessageSquareWarning} from "lucide-react";
const items=[{href:"/dashboard",label:"Home",icon:Home},{href:"/dashboard/orders",label:"Orders",icon:ShoppingBag},{href:"/dashboard/products",label:"Products",icon:Package},{href:"/dashboard/inventory",label:"Stock",icon:Boxes},{href:"/dashboard/appearance",label:"Design",icon:Palette},{href:"/dashboard/reviews",label:"Reviews",icon:Star},{href:"/dashboard/complaints",label:"Cases",icon:MessageSquareWarning}];
export function MerchantMobileNav(){
 const pathname=usePathname();
 if(pathname==="/dashboard/setup") return null;
 return <nav aria-label="Merchant navigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 px-2 pt-2 shadow-[0_-8px_30px_rgba(15,23,42,.08)] backdrop-blur md:hidden" style={{paddingBottom:"max(.5rem, env(safe-area-inset-bottom))"}}>
  <div className="mx-auto grid max-w-lg grid-cols-7 gap-1">{items.map(item=>{const active=item.href==="/dashboard"?pathname==="/dashboard":pathname===item.href||pathname.startsWith(item.href+"/");const Icon=item.icon;return <Link key={item.href} href={item.href} aria-current={active?"page":undefined} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold transition ${active?"bg-blue-50 text-blue-700":"text-slate-500 hover:bg-slate-50"}`}><Icon size={20} strokeWidth={active?2.5:2}/><span>{item.label}</span></Link>;})}</div>
 </nav>;
}
