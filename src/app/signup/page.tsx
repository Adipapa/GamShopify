"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent) {
    event.preventDefault(); setMessage(""); setBusy(true);
    try {
      const supabase=createSupabaseBrowserClient();
      const {error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:`${window.location.origin}/auth/callback`}});
      if(error) throw error;
      setMessage("Check your email to confirm your account. Your 14-day trial begins when your merchant workspace is created.");
    } catch(e) { setMessage(e instanceof Error?e.message:"Could not create account."); }
    finally { setBusy(false); }
  }
  return <main className="grid min-h-screen place-items-center px-5 py-12"><div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-soft"><Link href="/" className="text-lg font-bold">gam<span className="text-blue-600">shopify</span></Link><h1 className="mt-8 text-3xl font-bold">Create your account</h1><p className="mt-2 text-sm text-slate-500">Start building your online store with a 14-day free trial.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-medium">Your name<input required value={name} onChange={e=>setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3" autoComplete="name"/></label><label className="block text-sm font-medium">Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3" autoComplete="email"/></label><label className="block text-sm font-medium">Password<input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3" autoComplete="new-password"/></label><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-60">{busy?"Creating account…":"Create account"}</button></form>{message&&<p role="status" className="mt-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">{message}</p>}<p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link href="/login" className="font-semibold text-blue-600">Log in</Link></p></div></main>;
}