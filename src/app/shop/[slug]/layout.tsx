import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = await createClient();
  const { data: store } = await db
    .from("stores")
    .select("name,logo_url")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!store?.logo_url) return {};

  return {
    icons: {
      icon: store.logo_url,
      shortcut: store.logo_url,
      apple: store.logo_url
    }
  };
}

export default function StoreLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
