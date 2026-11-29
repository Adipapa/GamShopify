import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 100);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || !email || password.length < 10) return NextResponse.redirect(new URL("/signup?error=invalid", request.url));
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
    if (error || !data.user) return NextResponse.redirect(new URL("/signup?error=signup", request.url));
    const slug = `${slugify(name) || "my-shop"}-${data.user.id.slice(0, 6)}`;
    const { error: merchantError } = await supabase.from("merchants").insert({ owner_id: data.user.id, business_name: name, country_code: "GM" });
    if (merchantError) return NextResponse.redirect(new URL("/signup?error=profile", request.url));
    const { error: storeError } = await supabase.from("stores").insert({ owner_id: data.user.id, name: `${name}'s Store`, slug, status: "draft", currency: "GMD" });
    if (storeError) return NextResponse.redirect(new URL("/signup?error=store", request.url));
    return NextResponse.redirect(new URL(data.session ? "/dashboard" : "/login?message=check-email", request.url));
  } catch { return NextResponse.redirect(new URL("/signup?error=setup", request.url)); }
}