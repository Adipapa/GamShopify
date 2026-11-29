"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router=useRouter(); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const supabase=createSupabaseBrowserClient(); const {error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error; router.push("/merchant"); router.refresh(); }
    catch(e) { setMessage(e instanceof Error?e.message:"Unable to sign in."); }
    finally { setBusy(false); }
  }
  return <main className="grid min-h-screen place-items-center px-5 py-12"><div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-soft"><Link href="/" className="text-lg font-bold">gam<span className="text-blue-600">shopify</span></Link><h1 className="mt-8 text-3xl font-bold">Welcome back</h1><p className="mt-2 text-sm text-slate-500">Log in to manage your store.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-medium">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3"/></label><label className="block text-sm font-medium">Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3"/></label><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-60">{busy?"Signing in…":"Log in"}</button></form>{message&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{message}</p>}<p className="mt-6 text-center text-sm text-slate-500">New to GamShopify? <Link href="/signup" className="font-semibold text-blue-600">Create an account</Link></p></div></main>;
}