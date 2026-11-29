import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return NextResponse.redirect(new URL("/login?error=missing", request.url));
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return NextResponse.redirect(new URL("/login?error=invalid", request.url));
    return NextResponse.redirect(new URL("/dashboard", request.url));
  } catch { return NextResponse.redirect(new URL("/login?error=setup", request.url)); }
}