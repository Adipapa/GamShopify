import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=callback", request.url));
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth/callback] Code exchange failed", { message: error.message, code: error.code ?? null });
      return NextResponse.redirect(new URL("/login?error=callback", request.url));
    }
    return NextResponse.redirect(new URL(next, request.url));
  } catch (error) {
    console.error("[auth/callback] Callback setup failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.redirect(new URL("/login?error=setup", request.url));
  }
}
