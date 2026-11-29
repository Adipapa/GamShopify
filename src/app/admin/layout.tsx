import { redirect } from "next/navigation";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export default async function AdminLayout({children}:{children:React.ReactNode}){
 const supabase=await createSupabaseServerClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user?.email)redirect("/login");
 const allowed=(process.env.PLATFORM_ADMIN_EMAILS??"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!allowed.includes(user.email.toLowerCase()))redirect("/merchant");
 return <div className="min-h-screen bg-slate-50"><header className="flex items-center justify-between border-b bg-white px-6 py-4"><div className="flex items-center gap-6"><Link href="/admin" className="font-bold">GamShopify <span className="text-blue-600">Admin</span></Link><Link href="/admin/merchants" className="text-sm text-slate-600">Merchants</Link></div><Link href="/merchant" className="text-sm text-slate-500">Merchant workspace</Link></header><main className="mx-auto max-w-7xl p-5 md:p-8">{children}</main></div>;
}