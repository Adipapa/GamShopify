"use client";

import {useEffect,useRef,useState} from "react";
import {toBlob} from "html-to-image";
import {CheckCircle2,ArrowRight,Copy,Loader2,Download,Share2} from "lucide-react";
import {ReviewForm} from "@/components/review-form";

type Item={product_id:string|null;product_name:string;quantity:number;unit_price:number;line_total:number};
type Order={id:string;order_number:string;customer_name:string;status:string;payment_status:string;fulfillment_method:string;subtotal:number;delivery_fee:number;online_transaction_fee:number;commission_payer?:string;total:number;currency:string;created_at:string;items:Item[]};
type ComplaintMessage={id:string;sender_role:"merchant"|"admin";body:string;created_at:string};
type Complaint={id:string;category:string;status:string;admin_resolution:string|null;created_at:string;updated_at:string;messages:ComplaintMessage[]};
type Data={order:Order;store:{name:string;slug:string;logo_url:string|null;theme:unknown}|null;complaint:Complaint|null};

export function OrderConfirmation({slug,orderNumber,token}:{slug:string;orderNumber:string;token:string}){
 const [data,setData]=useState<Data|null>(null);
 const [error,setError]=useState("");
 const [retryCount,setRetryCount]=useState(0);
 const [downloading,setDownloading]=useState(false);
 const [sharing,setSharing]=useState(false);
 const [receiptMessage,setReceiptMessage]=useState("");
 const [receiptError,setReceiptError]=useState("");
 const [complaintCategory,setComplaintCategory]=useState("other");
 const [complaintDescription,setComplaintDescription]=useState("");
 const [complaintBusy,setComplaintBusy]=useState(false);
 const [complaintMessage,setComplaintMessage]=useState("");
 const [complaintError,setComplaintError]=useState("");
 const [showDetails,setShowDetails]=useState(false);
 const receiptRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  let active=true;
  let attempts=0;
  let firstLoad=true;
  const loadOrder=async()=>{
   try{
    const controller=new AbortController();
    const requestTimeout=window.setTimeout(()=>controller.abort(),10000);
    let response:Response;
    try { response=await fetch("/api/orders/track?orderNumber="+encodeURIComponent(orderNumber)+"&token="+encodeURIComponent(token),{cache:"no-store",signal:controller.signal}); } finally { window.clearTimeout(requestTimeout); }
    const body=await response.json();
    if(!response.ok)throw new Error(body.error||"Could not load order.");
    if(active){setData(body);setError("");}
    firstLoad=false;
    return body;
   }catch(value){
    if(active&&firstLoad)setError(value instanceof Error?value.message:"Could not load order.");
    return null;
   }
  };
  void loadOrder();
  const timer=window.setInterval(async()=>{
   attempts+=1;
   const latest=await loadOrder();
   if(latest?.order?.payment_status==="paid"||attempts>=36)window.clearInterval(timer);
  },5000);
  return()=>{active=false;window.clearInterval(timer);};
 },[orderNumber,token,retryCount]);
 const theme=(data?.store?.theme&&typeof data.store.theme==="object"?data.store.theme:{}) as {primaryColor?:string;accentColor?:string};
 const primary=theme.primaryColor||"#0755e8";
 const accent=theme.accentColor||"#ff9f1c";
 const money=(n:number)=>new Intl.NumberFormat("en-GM",{style:"currency",currency:data?.order.currency||"GMD"}).format(n);
 const date=(value:string)=>new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
 async function submitComplaint(){
  setComplaintBusy(true);setComplaintError("");setComplaintMessage("");
  try{const response=await fetch("/api/public/order-complaints",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderNumber,token,category:complaintCategory,description:complaintDescription})});const body=await response.json();if(!response.ok)throw new Error(body.error||"Could not submit complaint.");setData(current=>current?{...current,complaint:{id:body.complaint.id,category:complaintCategory,status:"open",admin_resolution:null,created_at:body.complaint.created_at,updated_at:body.complaint.created_at,messages:[]}}:current);setComplaintDescription("");setComplaintMessage("Your complaint has been submitted. Vendora will review it.");}
  catch(value){setComplaintError(value instanceof Error?value.message:"Could not submit complaint.");}
  finally{setComplaintBusy(false);}
 }
 async function makeReceiptBlob(){
  if(!receiptRef.current||!data)throw new Error("Receipt is not ready.");
  const blob=await toBlob(receiptRef.current,{cacheBust:true,pixelRatio:2,backgroundColor:"#ffffff"});
  if(!blob)throw new Error("The receipt image could not be generated.");
  return blob;
 }
 function saveReceipt(blob:Blob){
  if(!data)return;
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.download="Vendora-Receipt-"+data.order.order_number+".png";
  link.href=url;link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 async function downloadReceipt(){
  setDownloading(true);setReceiptError("");setReceiptMessage("");
  try{saveReceipt(await makeReceiptBlob());}
  catch(value){setReceiptError(value instanceof Error?value.message:"The receipt image could not be generated. Please try again.");}
  finally{setDownloading(false);}
 }
 async function shareReceipt(){
  if(!data)return;
  setSharing(true);setReceiptError("");setReceiptMessage("");
  try{
   const blob=await makeReceiptBlob();
   const file=new File([blob],"Vendora-Receipt-"+data.order.order_number+".png",{type:"image/png"});
   if(navigator.share&&navigator.canShare?.({files:[file]})){
    await navigator.share({files:[file],title:"Order receipt "+data.order.order_number,text:"Receipt from "+(data.store?.name||"Vendora")});
   }else if(navigator.share){
    await navigator.share({title:"Order receipt "+data.order.order_number,text:"View your order receipt and tracking details.",url:window.location.href});
    setReceiptMessage("Shared your secure receipt link. You can also download the receipt image.");
   }else{
    saveReceipt(blob);
    try{await navigator.clipboard.writeText(window.location.href);setReceiptMessage("Receipt image downloaded. The secure tracking link was copied so you can share the full order details.");}
    catch{setReceiptMessage("Receipt image downloaded. Share it from your device's photos or downloads.");}
   }
  }catch(value){
   if(value instanceof Error&&value.name==="AbortError")return;
   setReceiptError(value instanceof Error?value.message:"Could not share the receipt. Try downloading the image instead.");
  }finally{setSharing(false);}
 }
 if(error)return <main className="mx-auto max-w-xl px-5 py-16 text-center"><h1 className="text-2xl font-black">We couldn't load this order</h1><p className="mt-3 text-slate-500">{error}</p><button type="button" onClick={()=>{setError("");setRetryCount(value=>value+1);}} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Try loading order again</button><a className="mt-4 block font-bold" href={"/shop/"+slug}>Return to store</a></main>;
 if(!data)return <main className="mx-auto max-w-xl px-5 py-16 text-center"><Loader2 className="mx-auto animate-spin"/><p className="mt-3 text-sm text-slate-500">Preparing your order confirmation…</p></main>;
 const {order,store}=data;
 const labels:Record<string,string>={pending:"Received",confirmed:"Confirmed",processing:"Being prepared",ready:"Ready for collection",out_for_delivery:"Out for delivery",completed:"Completed",cancelled:"Cancelled"};
 const fulfillment=order.fulfillment_method==="delivery"?"Delivery":"Collection";
 return <main className="flex min-h-[100svh] flex-col items-center justify-center bg-slate-50 px-3 py-3">
  <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
   <div className="px-4 py-4 text-center text-white" style={{backgroundColor:primary}}>
    <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-white/15"><CheckCircle2 size={25}/></div>
    <p className="mt-2 text-[10px] font-bold uppercase tracking-[.18em]" style={{color:accent}}>Order received</p>
    <h1 className="mt-1 text-xl font-black">Thank you, {order.customer_name.split(" ")[0]}.</h1>
    <p className="mt-1 text-xs text-white/80">{store?.name||"Your store"} has received your order.</p>
   </div>
   <div className="p-4">
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
     <div className="min-w-0"><p className="text-[10px] text-slate-500">Order number</p><p className="truncate text-base font-black">{order.order_number}</p></div>
     <button onClick={()=>navigator.clipboard.writeText(order.order_number)} className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-2 text-[10px] font-bold"><Copy size={12}/> Copy</button>
    </div>
    <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
     <span className="rounded-full bg-blue-50 px-3 py-1.5 font-bold text-blue-800">Order: {labels[order.status]||order.status.replaceAll("_"," ")}</span>
     <span className={`rounded-full px-3 py-1.5 font-bold ${order.payment_status==="paid"?"bg-emerald-50 text-emerald-800":"bg-amber-50 text-amber-800"}`}>Payment: {order.payment_status==="paid"?"Paid":"Not confirmed"}</span>
    </div>
    <div className="mt-4">
     <div className="flex items-center justify-between"><h2 className="text-sm font-black">Order summary</h2><span className="text-[10px] text-slate-400">{order.items.length} {order.items.length===1?"item":"items"}</span></div>
     <div className="mt-2 divide-y divide-slate-100">
      {order.items.slice(0,3).map((item,i)=><div key={i} className="flex items-center justify-between gap-3 py-2 text-xs"><div className="min-w-0"><p className="truncate font-semibold">{item.product_name}</p><p className="text-[10px] text-slate-500">Qty {item.quantity}</p></div><b className="shrink-0">{money(Number(item.line_total))}</b></div>)}
      {order.items.length>3&&<p className="py-2 text-[10px] font-semibold text-slate-500">+ {order.items.length-3} more items</p>}
     </div>
    </div>
    <div className="mt-2 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
     <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{money(Number(order.subtotal))}</span></div>
     <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{money(Number(order.delivery_fee))}</span></div>
     {order.commission_payer!=="vendor"&&Number(order.online_transaction_fee)>0&&<div className="flex justify-between"><span className="text-slate-500">Vendora Commission (1.75%)</span><span>{money(Number(order.online_transaction_fee))}</span></div>}
     <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-black"><span>Total</span><span>{money(Number(order.total))}</span></div>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
     <button type="button" onClick={downloadReceipt} disabled={downloading||sharing} className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-black text-white disabled:opacity-60" style={{backgroundColor:primary}}>{downloading?<Loader2 size={14} className="animate-spin"/>:<Download size={14}/>} Download</button>
     <button type="button" onClick={shareReceipt} disabled={downloading||sharing} className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-black text-slate-800 disabled:opacity-60">{sharing?<Loader2 size={14} className="animate-spin"/>:<Share2 size={14}/>} Share receipt</button>
    </div>
    {receiptError&&<p role="alert" className="mt-2 text-center text-[10px] text-rose-600">{receiptError}</p>}
    {receiptMessage&&<p role="status" className="mt-2 text-center text-[10px] text-emerald-700">{receiptMessage}</p>}
    <button type="button" onClick={()=>setShowDetails(value=>!value)} className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">{showDetails?"Hide order details and support":"View full details · tracking · support"}</button>
    <a href={"/shop/"+slug} className="mt-2 flex items-center justify-center gap-1 py-1 text-xs font-bold" style={{color:primary}}>{store?.name||"Back to store"} <ArrowRight size={13}/></a>
   </div>
  </div>
  {showDetails&&<div className="mt-3 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4">
   <div className="mb-4"><p className="font-bold">Keep this tracking link</p><p className="mt-1 text-xs text-slate-500">Use this private link to check order and payment progress. Keep it private.</p><button onClick={()=>navigator.clipboard.writeText(window.location.href)} className="mt-2 text-xs font-bold" style={{color:primary}}>Copy tracking link</button></div>
       {order.status==="completed"&&order.items.some(item=>item.product_id)&&<section className="mt-7 border-t border-slate-100 pt-6"><h2 className="text-lg font-black">How was your purchase?</h2><p className="mt-1 text-sm text-slate-500">Your feedback helps other customers make informed choices.</p><div className="mt-4 space-y-3">{[...new Map(order.items.filter(item=>item.product_id).map(item=>[item.product_id,item])).values()].map(item=><ReviewForm key={item.product_id} orderNumber={order.order_number} token={token} productId={item.product_id!} productName={item.product_name}/>)}</div></section>}
    <section className="mt-7 border-t border-slate-100 pt-6"><h2 className="text-lg font-black">Need help with this order?</h2><p className="mt-1 text-sm text-slate-500">Report a problem privately to Vendora using this secure order link.</p>{data.complaint?<div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="font-bold text-emerald-900">Complaint {data.complaint.status.replaceAll("_"," ")}</p><p className="mt-1 text-sm text-emerald-800">Submitted {date(data.complaint.created_at)}</p>{data.complaint.messages?.map(message=><div key={message.id} className="mt-3 border-t border-emerald-200 pt-3"><p className="text-xs font-bold text-emerald-900">{message.sender_role==="merchant"?"Seller response":"Vendora support"} · {date(message.created_at)}</p><p className="mt-1 whitespace-pre-wrap text-sm text-emerald-950">{message.body}</p></div>)}{data.complaint.admin_resolution&&<p className="mt-3 whitespace-pre-wrap text-sm text-emerald-900"><b>Vendora decision:</b> {data.complaint.admin_resolution}</p>}</div>:<div className="mt-3 space-y-3"><select value={complaintCategory} onChange={e=>setComplaintCategory(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option value="not_received">Order not received</option><option value="wrong_item">Wrong item received</option><option value="damaged_item">Item arrived damaged</option><option value="quality_issue">Product quality issue</option><option value="refund_request">Refund request</option><option value="seller_conduct">Seller conduct</option><option value="payment_issue">Payment issue</option><option value="other">Other</option></select><textarea value={complaintDescription} onChange={e=>setComplaintDescription(e.target.value)} rows={4} maxLength={2000} placeholder="Explain what happened (at least 20 characters)…" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/>{complaintError&&<p role="alert" className="text-sm text-rose-600">{complaintError}</p>}{complaintMessage&&<p role="status" className="text-sm text-emerald-700">{complaintMessage}</p>}<button type="button" disabled={complaintBusy||complaintDescription.trim().length<20} onClick={submitComplaint} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{complaintBusy?"Submitting…":"Submit complaint to Vendora"}</button><p className="text-xs text-slate-400">One complaint is allowed per order. Your complaint and order details are shared with Vendora support.</p></div>}</section>

  </div>}
  <div aria-hidden="true" style={{position:"fixed",left:0,top:0,transform:"translateX(-105%)",pointerEvents:"none"}}>
  <div ref={receiptRef} style={{position:"relative",width:"720px",padding:"36px",background:"#ffffff",color:"#0f172a",fontFamily:"Arial, sans-serif"}}>
   <div style={{borderBottom:"3px solid "+primary,paddingBottom:"24px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:"24px"}}>
    <div style={{display:"flex",alignItems:"center",gap:"18px",minWidth:0}}>
     <div><div style={{fontSize:"26px",fontWeight:800,color:primary}}>{store?.name||"Store"}</div><div style={{fontSize:"13px",color:"#64748b",marginTop:"5px"}}>Customer order receipt</div></div>
    </div>
    <div style={{textAlign:"right",flexShrink:0}}><div style={{fontSize:"12px",fontWeight:700,letterSpacing:"2px",color:accent}}>ORDER RECEIPT</div><div style={{fontSize:"20px",fontWeight:800,marginTop:"7px"}}>{order.order_number}</div></div>
   </div>
   <div style={{display:"flex",justifyContent:"space-between",gap:"24px",padding:"26px 0",borderBottom:"1px solid #e2e8f0"}}>
    <div><div style={{fontSize:"11px",color:"#64748b",textTransform:"uppercase",letterSpacing:"1px"}}>Customer</div><div style={{fontSize:"17px",fontWeight:700,marginTop:"7px"}}>{order.customer_name}</div></div>
    <div style={{textAlign:"right"}}><div style={{fontSize:"11px",color:"#64748b",textTransform:"uppercase",letterSpacing:"1px"}}>Date</div><div style={{fontSize:"15px",fontWeight:700,marginTop:"7px"}}>{date(order.created_at)}</div></div>
   </div>
   <div style={{padding:"24px 0"}}>
    <div style={{fontSize:"12px",fontWeight:800,letterSpacing:"1.5px",color:primary,marginBottom:"14px"}}>ITEMS PURCHASED</div>
    {order.items.map((item,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",gap:"20px",padding:"13px 0",borderBottom:"1px solid #f1f5f9",fontSize:"15px"}}><div><div style={{fontWeight:700}}>{item.product_name}</div><div style={{fontSize:"12px",color:"#64748b",marginTop:"5px"}}>Quantity: {item.quantity} × {money(Number(item.unit_price))}</div></div><div style={{fontWeight:700,whiteSpace:"nowrap"}}>{money(Number(item.line_total))}</div></div>)}
   </div>
   <div style={{borderTop:"2px solid "+primary,paddingTop:"18px"}}>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:"13px",padding:"5px 0"}}><span>Subtotal</span><span>{money(Number(order.subtotal))}</span></div>
    <div style={{display:"flex",justifyContent:"space-between",fontSize:"13px",padding:"5px 0"}}><span>Delivery</span><span>{money(Number(order.delivery_fee))}</span></div>
    {order.commission_payer!=="vendor"&&Number(order.online_transaction_fee)>0&&<div style={{display:"flex",justifyContent:"space-between",fontSize:"13px",padding:"5px 0"}}><span>Vendora Commission (1.75%)</span><span>{money(Number(order.online_transaction_fee))}</span></div>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",borderTop:"1px solid #e2e8f0",marginTop:"10px",paddingTop:"14px"}}><div><div style={{fontSize:"12px",color:"#64748b"}}>FULFILMENT · {fulfillment.toUpperCase()}</div><div style={{fontSize:"12px",color:"#64748b",marginTop:"7px"}}>PAYMENT · {(order.payment_status==="unpaid"?"UNPAID":order.payment_status).toUpperCase()}</div></div><div style={{textAlign:"right"}}><div style={{fontSize:"12px",color:"#64748b",letterSpacing:"1px"}}>TOTAL</div><div style={{fontSize:"30px",fontWeight:900,color:primary,marginTop:"5px"}}>{money(Number(order.total))}</div></div></div>
   </div>
   <div style={{marginTop:"30px",paddingTop:"18px",borderTop:"1px solid #e2e8f0",textAlign:"center",fontSize:"12px",color:"#64748b"}}>Thank you for shopping with {store?.name||"us"}. Powered by Vendora.</div>
  </div>
  </div>

 </main>;
}
