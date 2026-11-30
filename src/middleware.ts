import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const storePath = pathname.match(/^\/store\/([a-z0-9]+(?:-[a-z0-9]+)*)(\/.*)?$/i);
  if (storePath) {
    const target = request.nextUrl.clone();
    target.pathname = "/shop/" + storePath[1].toLowerCase() + (storePath[2] ?? "");
    return NextResponse.rewrite(target);
  }

  const host = request.headers.get("host")?.toLowerCase().split(":")[0] ?? "";
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "").toLowerCase().split(":")[0];
  const reserved = new Set(["www", "app", "admin", "api"]);
  if (rootDomain && host.endsWith("." + rootDomain)) {
    const subdomain = host.slice(0, -(rootDomain.length + 1));
    if (subdomain && !subdomain.includes(".") && !reserved.has(subdomain)) {
      const target = request.nextUrl.clone();
      target.pathname = "/shop/" + subdomain + (pathname === "/" ? "" : pathname);
      return NextResponse.rewrite(target);
    }
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options as never));
      }
    }
  });

  const { data: { user } } = await supabase.auth.getUser();
  const { pathname: currentPath, search } = request.nextUrl;
  const isProtected = currentPath === "/dashboard" || currentPath.startsWith("/dashboard/");
  const isAuthPage = currentPath === "/login" || currentPath === "/signup";

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", currentPath + search);
    return copyCookies(response, NextResponse.redirect(loginUrl));
  }

  // Keep the merchant moving through a template-first setup, then product management.
  if (user && currentPath === "/dashboard") {
    const { data: store } = await supabase.from("stores").select("onboarding_step")
      .eq("owner_id", user.id).maybeSingle();
    const step = store?.onboarding_step;
    const nextPath = step === "store_details" ? "/dashboard/setup"
      : step === "template_selection" ? "/dashboard/appearance"
      : step === "manage_products" ? "/dashboard/products"
      : step === "publish" ? "/dashboard/publish"
      : null;
    if (nextPath) {
      const target = request.nextUrl.clone();
      target.pathname = nextPath;
      target.search = "";
      return copyCookies(response, NextResponse.redirect(target));
    }
  }

  if (isAuthPage && user) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return copyCookies(response, NextResponse.redirect(dashboardUrl));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
};
