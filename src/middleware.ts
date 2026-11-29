import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies: { name: string; value: string; options: Parameters<typeof request.cookies.set>[2] }[]) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        }
      }
    });
    await supabase.auth.getUser();
  }

  // Resolve merchant subdomains to the shared storefront route.
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (rootDomain && host && host.endsWith(`.${rootDomain.toLowerCase()}`)) {
    const slug = host.slice(0, -(rootDomain.length + 1));
    if (slug && !slug.includes(".") && !["www", "admin", "app"].includes(slug)) {
      const target = request.nextUrl.clone();
      target.pathname = `/s/${slug}${request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname}`;
      const rewrite = NextResponse.rewrite(target);
      response.cookies.getAll().forEach(cookie => rewrite.cookies.set(cookie));
      return rewrite;
    }
  }
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"] };