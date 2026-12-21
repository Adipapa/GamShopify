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
    ? await supabase.from("payment_connections").select("status,provider_account_ref,metadata").eq("store_id",store.id).eq("owner_id",user.id).eq("provider","modem_pay").maybeSingle()
    : {data:null};

  const metadata = (connection?.metadata ?? {}) as Record<string,unknown>;
  const configured = connection?.status === "connected" && !!connection.provider_account_ref && metadata.split_account === true;
  const ready = !!env.MODEMPAY_SECRET_KEY;
  const message = params.modem === "saved"
    ? "Your Modem Pay settlement details have been saved."
    : params.error === "not_configured"
      ? "Vendora's Modem Pay server key has not been configured."
      : params.error === "save_failed"
        ? "Modem Pay could not save the settlement details. Check the details and try again."
        : params.error === "invalid"
          ? "Please enter a valid wallet provider and mobile money number."
          : params.error === "store"
            ? "Create your store before configuring payments."
            : null;

  return <main className="min-h-screen bg-[#fffdf9] px-5 py-8 sm:px-8 sm:py-12">
    <div className="mx-auto max-w-3xl">
      <Link href="/" aria-label="Vendora home" className="mb-6 inline-flex"><Image src="/images/vendorlogo.png" alt="Vendora" width={170} height={96} priority className="h-12 w-auto object-contain"/></Link>
      <Link href="/dashboard" className="block text-sm font-bold text-[#0755e8]">← Dashboard</Link>
      <p className="mt-7 text-xs font-black uppercase tracking-[.2em] text-[#e58a0c]">Store payment settings</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10234f] sm:text-4xl">Set up Modem Pay payouts</h1>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-[#68758d]">Vendora uses one central Modem Pay merchant account. Add the wallet where your shop should receive its share of customer payments. You do not need to open a separate Modem Pay merchant account.</p>
      {message && <div role="status" className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">{message}</div>}

      <section className="mt-7 rounded-2xl border border-[#e2e9f5] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#10234f] text-xl font-black text-white">M</div><div><h2 className="font-black text-[#10234f]">Modem Pay split payments</h2><p className="text-xs text-[#758198]">Vendor settlement wallet</p></div></div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-black ${configured ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-800"}`}>{configured ? "Payout details saved" : "Setup required"}</span>
        </div>

        <div className="mt-6 rounded-xl border border-[#dce7ff] bg-[#f5f8ff] p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#60708d]">Vendora commission</p>
          <p className="mt-1 text-2xl font-black text-[#10234f]">1.75%</p>
          <p className="mt-1 text-xs leading-5 text-[#60708d]">The vendor sub-account receives 98.25% of the amount remaining after Modem Pay processing fees when Vendora pays those fees. Vendora retains the remaining 1.75%. The final split follows Modem Pay's fee calculation and rounding.</p>
        </div>

        <div className="mt-5 space-y-2 text-sm text-[#52617b]">
          <p>✓ Customers pay directly from your Vendora storefront.</p>
          <p>✓ Modem Pay automatically allocates your vendor share to your nominated wallet.</p>
          <p>✓ Vendora keeps its 1.75% share in its central Modem Pay balance.</p>
          <p>✓ Vendor wallet balance becomes payable once it reaches GMD 10.</p>
        </div>

        {!ready ? <p className="mt-6 rounded-xl bg-orange-50 p-4 text-sm text-orange-900">The central Modem Pay API key must be configured by Vendora before payout details can be saved.</p> : (
          <form action="/api/modem/sub-account" method="post" className="mt-7 space-y-4">
            <div>
              <label htmlFor="settlement_code" className="mb-2 block text-sm font-bold text-[#10234f]">Wallet provider</label>
              <select id="settlement_code" name="settlement_code" required defaultValue={typeof metadata.settlement_code === "string" ? metadata.settlement_code : "wave"} className="w-full rounded-xl border border-[#dce4f0] bg-white px-4 py-3 text-sm text-[#10234f]">
                <option value="wave">Wave</option>
                <option value="afrimoney">Afrimoney</option>
              </select>
            </div>
            <div>
              <label htmlFor="account_number" className="mb-2 block text-sm font-bold text-[#10234f]">Mobile money number</label>
              <input id="account_number" name="account_number" type="tel" inputMode="numeric" autoComplete="tel" required minLength={6} maxLength={15} pattern="[0-9]{6,15}" placeholder="e.g. 7XXXXXX" className="w-full rounded-xl border border-[#dce4f0] bg-white px-4 py-3 text-sm text-[#10234f]" />
              <p className="mt-2 text-xs text-[#758198]">Enter digits only. Double-check the number: payouts go to this wallet.</p>
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#0755e8] px-5 py-4 text-sm font-black text-white shadow-lg shadow-blue-900/10 transition hover:bg-blue-700">Save payout details and enable payments →</button>
          </form>
        )}
        {configured && <p className="mt-4 text-xs text-[#758198]">Current wallet: {String(metadata.settlement_code || "—")} ending in {String(metadata.account_last4 || "—")}. Enter new details above to change the payout destination.</p>}
      </section>
      <p className="mt-5 text-xs leading-5 text-[#8993a6]">Modem Pay holds the vendor sub-account and handles the split. Vendor balances become eligible for payout at GMD 10. Do not submit a wallet number unless it belongs to the business or its authorised recipient.</p>
    </div>
  </main>;
}
