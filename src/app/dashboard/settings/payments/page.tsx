export const dynamic = "force-dynamic";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export default async function PaymentsSettings({searchParams}:{searchParams:Promise<{modem?:string;error?:string}>}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {data:{user}} = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const {data:store} = await supabase.from("stores").select("id,name").eq("owner_id",user.id).maybeSingle();
  const {data:connection} = store
    ? await supabase.from("payment_connections").select("status,metadata").eq("store_id",store.id).eq("owner_id",user.id).eq("provider","modem_pay").maybeSingle()
    : {data:null};
  const metadata = (connection?.metadata ?? {}) as Record<string,unknown>;
  const configured = connection?.status === "connected" && typeof metadata.payout_account_number === "string" && !!metadata.payout_account_number;
  const ready = !!env.MODEMPAY_SECRET_KEY;
  const payoutAvailableAt = typeof metadata.payout_available_at === "string" ? new Date(metadata.payout_available_at) : null;
  const securityHoldActive = !!payoutAvailableAt && Number.isFinite(payoutAvailableAt.getTime()) && payoutAvailableAt.getTime() > Date.now();
  const message = params.modem === "security_hold" ? "Your Wave number was changed. A 48-hour security hold is active for this store's new online checkouts."
    : params.modem === "saved" ? "Your vendor payout wallet has been saved. New vendors can receive payments immediately."
    : params.error === "not_configured" ? "Vendora's central Modem Pay API key has not been configured."
    : params.error === "save_failed" ? "Vendora could not save your payout details. Please try again."
    : params.error === "audit_failed" ? "Vendora could not securely record this wallet change, so the change was not accepted. Please try again or contact support."
    : params.error === "invalid" ? "Enter a valid Wave or Afrimoney wallet number."
    : params.error === "store" ? "Create your store before configuring payouts." : null;
  return <main className="min-h-screen bg-[#fffdf9] px-5 py-8 sm:px-8 sm:py-12">
    <div className="mx-auto max-w-3xl">
      <Link href="/" aria-label="Vendora home" className="mb-6 inline-flex"><Image src="/images/vendorlogo.png" alt="Vendora" width={170} height={96} priority className="h-12 w-auto object-contain"/></Link>
      <Link href="/dashboard" className="block text-sm font-bold text-[#0755e8]">← Dashboard</Link>
      <p className="mt-7 text-xs font-black uppercase tracking-[.2em] text-[#e58a0c]">Store payment settings</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10234f] sm:text-4xl">Vendor payout details</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-[#68758d]">Vendora collects customer payments through one central Modem Pay merchant account. Add the Wave or Afrimoney wallet where your store should receive its order proceeds. You do not need a separate Modem Pay merchant account.</p>
      {message && <div role="status" className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">{message}</div>}
      {securityHoldActive && <div role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-black">48-hour Wave number change security hold</p>
        <p className="mt-1">New online checkouts are paused until {payoutAvailableAt!.toLocaleString()}. This applies only when an existing Wave wallet number is replaced with a different Wave number. A vendor adding their first number is not held.</p>
        <p className="mt-1">Orders created before the change keep their original payout destination.</p>
      </div>}
      <section className="mt-7 rounded-2xl border border-[#e2e9f5] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#10234f] text-xl font-black text-white">M</div><div><h2 className="font-black text-[#10234f]">Modem Pay vendor payouts</h2><p className="text-xs text-[#758198]">Wave or Afrimoney wallet</p></div></div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-black ${configured ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-800"}`}>{configured ? "Payout details saved" : "Setup required"}</span>
        </div>
        <div className="mt-6 rounded-xl border border-[#dce7ff] bg-[#f5f8ff] p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#60708d]">Vendora Commission</p>
          <p className="mt-1 text-2xl font-black text-[#10234f]" >7.5%</p>
          <p className="mt-1 text-xs leading-5 text-[#60708d]">The vendor pays Vendora's 7.5% commission on the product subtotal. Customers pay the product subtotal and delivery fee only. Vendora deducts its commission from the vendor's proceeds, and the remaining proceeds plus the full delivery fee are paid to the wallet below after payment is confirmed and funds are available in Vendora's Modem Pay balance.</p>
        </div>
        <div className="mt-5 space-y-2 text-sm text-[#52617b]">
          <p>✓ Customers pay through Vendora's central Modem Pay account.</p>
          <p>✓ No separate Modem Pay merchant account is required for your store.</p>
          <p>✓ Vendor payout is triggered after a successful payment, once funds are available.</p>
          <p>✓ Modem Pay requires a minimum mobile-money payout of GMD 10.</p>
        </div>
        {!ready ? <p className="mt-6 rounded-xl bg-orange-50 p-4 text-sm text-orange-900">Vendora's central Modem Pay API key must be configured before payout details can be saved.</p> : (
          <form action="/api/modem/sub-account" method="post" className="mt-7 space-y-4">
            <div><label htmlFor="settlement_code" className="mb-2 block text-sm font-bold text-[#10234f]">Wallet provider</label>
              <select id="settlement_code" name="settlement_code" required defaultValue={metadata.settlement_code === "1002" || metadata.settlement_code === "afrimoney" ? "1002" : "1001"} className="w-full rounded-xl border border-[#dce4f0] bg-white px-4 py-3 text-sm text-[#10234f]">
                <option value="1001">Wave</option><option value="1002">Afrimoney</option>
              </select>
            </div>
            <div><label htmlFor="account_number" className="mb-2 block text-sm font-bold text-[#10234f]">Mobile money number</label>
              <input id="account_number" name="account_number" type="tel" inputMode="numeric" autoComplete="tel" required minLength={7} maxLength={9} pattern="[2-9][0-9]{6,8}" placeholder="e.g. 7XXXXXX" defaultValue={typeof metadata.payout_account_number === "string" ? metadata.payout_account_number : ""} className="w-full rounded-xl border border-[#dce4f0] bg-white px-4 py-3 text-sm text-[#10234f]"/>
              <p className="mt-2 text-xs text-[#758198]">Enter a Gambian wallet number without +220. Double-check the number: payouts go directly to this wallet.</p>
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#0755e8] px-5 py-4 text-sm font-black text-white shadow-lg shadow-blue-900/10 transition hover:bg-blue-700">Save payout details →</button>
          </form>
        )}
        {configured && <p className="mt-4 text-xs text-[#758198]">Current wallet: {String(metadata.settlement_code === "1002" ? "Afrimoney" : "Wave")} ending in {String(metadata.account_last4 || "—")}. Update the details above to change the payout destination.</p>}
      </section>
      <p className="mt-5 text-xs leading-5 text-[#8993a6]">First-time wallet setup is available immediately. For security, replacing one Wave number with another activates a 48-hour hold on new online checkouts; switching networks does not. Every change is recorded in Vendora's audit log. Each order keeps the payout wallet that was on file when the order was created. Payouts are sent from Vendora's central Modem Pay balance. Processing fees may apply.</p>
    </div>
  </main>;
}
