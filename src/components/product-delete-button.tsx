"use client";
import {useState} from "react";
export function ProductDeleteButton({productId,productName}:{productId:string;productName:string}){
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 async function remove(){
  if(!window.confirm("Delete “"+productName+"”? This cannot be undone."))return;
  setBusy(true);setError("");
  try{const response=await fetch("/api/products/"+productId,{method:"DELETE"});const body=await response.json();if(!response.ok)throw new Error(body.error??"Could not delete product.");window.location.reload();}
  catch(reason){setError(reason instanceof Error?reason.message:"Could not delete product.");setBusy(false);}
 }
 return <div className="flex flex-col items-end gap-1"><button type="button" disabled={busy} onClick={remove} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">{busy?"Deleting…":"Delete product"}</button>{error&&<p role="alert" className="max-w-48 text-right text-xs text-rose-700">{error}</p>}</div>;
}