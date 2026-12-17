export const dynamic = "force-dynamic";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export default async function PaymentsSettings({searchParams}:{searchParams:Promise<{modem?:string;error?:string}>}) {
  const params=await searchParams;
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect("/login");
  const {data:store}=await supabase.from("stores").select("id,name").eq("owner_id",user.id).maybeSingle();
  const {data:connection}=store?await supabase.from("payment_connections").select("status,provider_account_ref,metadata").eq("store_id",store.id).eq("owner_id",user.id).eq("provider","modem_pay").maybeSingle():{data:null};
  const ready=!!env.MODEMPAY_SECRET_KEY;
  const connected=connection?.status==="connected"&&!!connection.provider_account_ref;
  const message=params.modem==="connected"?"Your Modem Pay account is connected.":params.modem==="retry"?"The previous linking link may have expired. Generate a new one.":params.modem==="not_linked"?"The account was not linked. Please try again.":params.error==="not_configured"?"Vendora's Modem Pay server key has not been configured yet.":params.error==="link_failed"?"Modem Pay could not create a merchant linking link. Check platform approval and server logs.":params.error==="save_failed"?"The link was created but Vendora could not save its details. Contact support.":null;
  return <main className="min-h-screen bg-[#fffdf9] px-5 py-8 sm:px-8 sm:py-12">
    <div className="mx-auto max-w-3xl">
      <Link href="/" aria-label="Vendora home" className="mb-6 inline-flex"><Image src="/images/vendorlogo.png" alt="Vendora" width={170} height={96} priority className="h-12 w-auto object-contain"/></Link>
      <Link href="/dashboard" className="block text-sm font-bold text-[#0755e8]">← Dashboard</Link>
      <p className="mt-7 text-xs font-black uppercase tracking-[.2em] text-[#e58a0c]">Store payment settings</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10234f] sm:text-4xl">Connect Modem Pay</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-[#68758d]">Link your own verified Modem Pay business account. Customer payments settle to your business account; Vendora receives only its approved platform fee.</p>
      {message&&<div role="status" className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">{message}</div>}
      <section className="mt-7 rounded-2xl border border-[#e2e9f5] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#10234f] text-xl font-black text-white">M</div><div><h2 className="font-black text-[#10234f]">Modem Pay Platforms</h2><p className="text-xs text-[#758198]">Multi-merchant payment connection</p></div></div><span className={`rounded-full px-3 py-1.5 text-xs font-black ${connected?"bg-blue-50 text-blue-700":"bg-orange-50 text-orange-800"}`}>{connected?"Connected":connection?.status==="pending"?"Link pending":"Not connected"}</span></div>
        <div className="mt-6 rounded-xl border border-[#dce7ff] bg-[#f5f8ff] p-4"><p className="text-xs font-bold uppercase tracking-wider text-[#60708d]">Vendora platform commission</p><p className="mt-1 text-2xl font-black text-[#10234f]">1.75%</p><p className="mt-1 text-xs leading-5 text-[#60708d]">Automatically collected by Modem Pay from each successful order payment and credited to Vendora. The merchant receives the remaining sale proceeds, less Modem Pay processing charges.</p></div>
        <ul className="mt-5 space-y-3 text-sm text-[#52617b]"><li>✓ Wave, Afrimoney, QMoney, APS, Yonna and supported card methods.</li><li>✓ Your customers pay for orders from your storefront.</li><li>✓ Your sales proceeds settle to your own Modem Pay account.</li><li>✓ Vendora never holds your sales proceeds.</li></ul>
        {connected?<div className="mt-6 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">Your shop is linked to a Modem Pay account. Payments can be accepted when the account is approved for live transactions. The 1.75% Vendora platform fee must also be approved for this linked account by Modem Pay and accepted by you before it applies.</div>:<form action="/api/modem/onboarding" method="post" className="mt-7"><button disabled={!ready} className="w-full rounded-xl bg-[#0755e8] px-5 py-4 text-sm font-black text-white shadow-lg shadow-blue-900/10 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300">{ready?"Connect your Modem Pay account":"Payment integration awaiting server configuration"} →</button></form>}
        {!ready&&<p className="mt-3 text-xs leading-5 text-[#8a94a8]">The platform API key must be added to Netlify environment variables before merchant linking can begin.</p>}
        <p className="mt-5 text-xs leading-5 text-[#8993a6]">Vendora uses a secure Modem Pay authorisation page. Never share your Modem Pay password, PIN or API key with another merchant.</p>
      </section>
      <p className="mt-5 text-xs text-[#8993a6]">Need a Modem Pay account? <a href="https://merchant.modempay.com/" target="_blank" rel="noreferrer" className="font-bold text-[#0755e8] underline">Open Modem Pay</a>. Platform access and the 1.75% fee must be approved by Modem Pay. Existing linked merchants must accept the updated fee terms before the new rate can apply.</p>
    </div>
  </main>;
}
