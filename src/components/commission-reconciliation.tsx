type Payment={id:string;owner_id:string;provider:string;provider_reference:string|null;amount:number;currency:string;platform_fee_amount:number;provider_fee_share_amount:number|null;vendora_net_commission_amount:number|null;merchant_net_amount:number|null;settlement_status:string;provider_settlement_reference:string|null;settlement_note?:string|null;paid_at:string|null};
type Props={payments:Payment[];merchantNames:Record<string,string>};
const money=(value:number,currency="GMD")=>new Intl.NumberFormat("en-GM",{style:"currency",currency}).format(value);
const date=(value?:string|null)=>value?new Intl.DateTimeFormat("en-GB",{dateStyle:"medium"}).format(new Date(value)):"—";

export function CommissionReconciliation({payments,merchantNames}:Props){
 return <div className="mt-4 overflow-x-auto">
  <table className="w-full min-w-[760px] text-left text-xs">
   <thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Payment reference</th><th className="p-3">Merchant</th><th className="p-3">Customer paid</th><th className="p-3">Vendora commission</th><th className="p-3">Vendor proceeds</th><th className="p-3">Allocation status</th><th className="p-3">Date</th></tr></thead>
   <tbody className="divide-y divide-slate-100">{payments.map(p=><tr key={p.id}>
    <td className="p-3 font-mono">{p.provider_reference||p.id.slice(0,8)}</td>
    <td className="p-3">{merchantNames[p.owner_id]||p.owner_id.slice(0,8)}</td>
    <td className="p-3 font-semibold">{money(Number(p.amount),p.currency)}</td>
    <td className="p-3 font-semibold">{p.vendora_net_commission_amount===null?"—":money(Number(p.vendora_net_commission_amount),p.currency)}</td>
    <td className="p-3">{p.merchant_net_amount===null?"—":money(Number(p.merchant_net_amount),p.currency)}</td>
    <td className="p-3"><span className={"rounded-full px-2 py-1 font-bold "+(p.settlement_status==="reconciled"?"bg-emerald-50 text-emerald-700":p.settlement_status==="exception"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-800")}>{p.settlement_status==="reconciled"?"Allocated":p.settlement_status==="exception"?"Needs attention":"Awaiting vendor payout"}</span>{p.provider_settlement_reference&&<p className="mt-1 font-mono text-[10px] text-slate-400">Transfer {p.provider_settlement_reference}</p>}{p.settlement_note&&<p className="mt-1 max-w-48 text-[10px] text-rose-700">{p.settlement_note}</p>}</td>
    <td className="p-3 text-slate-500">{date(p.paid_at)}</td>
   </tr>)}</tbody>
  </table>
  {payments.length===0&&<p className="py-6 text-center text-sm text-slate-500">No paid customer-order payments with commission data yet.</p>}
  <p className="mt-3 text-[10px] leading-4 text-slate-500">Allocation status updates automatically from verified Modem Pay payment and vendor-transfer events. It does not claim that Modem Pay has completed its separate bank settlement to Vendora.</p>
 </div>;
}
