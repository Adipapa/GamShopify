import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: FormDataEntryValue | null) {
  const path = typeof value === "string" ? value : "";
  return path.startsWith("/") && !path.startsWith("//") ? path : "/dashboard";
}

function requestOrigin(request: Request) {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host") || new URL(request.url).host;
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto === "https" || forwardedProto === "http"
    ? forwardedProto
    : new URL(request.url).protocol.replace(":", "");
  return `${proto}://${host}`;
}

function redirectTo(request: Request, path: string) {
  return NextResponse.redirect(new URL(path, requestOrigin(request)), 303);
}

export async function POST(request: Request) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNextPath(form.get("next"));

  if (!email || !password) {
    return redirectTo(request, "/login?error=missing");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      // Keep the detailed message in server logs; expose only the non-secret error code.
      console.error("[auth/login] Supabase sign-in rejected", {
        message: error.message,
        status: error.status ?? null,
        code: error.code ?? null,
      });
      const code = String(error.code || "").toLowerCase();
      const message = error.message.toLowerCase();
      const reason = code.includes("email_not_confirmed") || message.includes("email not confirmed")
        ? "email_not_confirmed"
        : code.includes("rate_limit") || code.includes("too_many") || error.status === 429
          ? "rate_limited"
          : code.includes("user_banned") || code.includes("user_disabled")
            ? "account_disabled"
            : error.status === 500 || error.status === 503
              ? "service_unavailable"
              : "invalid_credentials";
      return redirectTo(request, `/login?error=invalid&reason=${reason}`);
    }

    return redirectTo(request, next);
  } catch (error) {
    console.error("[auth/login] Login setup failed", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return redirectTo(request, "/login?error=setup");
  }
}
