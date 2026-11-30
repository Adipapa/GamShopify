import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ storeId: z.string().uuid() });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid store." }, { status: 400 });

  const { data: store } = await supabase.from("stores")
    .select("id,slug,name,status,theme")
    .eq("id", parsed.data.storeId).eq("owner_id", user.id).maybeSingle();

  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  if (!store.name?.trim() || !store.slug?.trim()) {
    return NextResponse.json({ error: "Complete your store name and web address before publishing." }, { status: 400 });
  }
  const selectedTheme = store.theme as { template?: string } | null;
  if (!selectedTheme?.template || !["modern","minimal","classic","bold"].includes(selectedTheme.template)) {
    return NextResponse.json({ error: "Choose a store template before publishing." }, { status: 400 });
  }

  const { error } = await supabase.from("stores")
    .update({
      status: "published",
      published_at: store.status === "published" ? undefined : new Date().toISOString(),
      onboarding_step: "completed"
    })
    .eq("id", store.id).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Could not publish your store." }, { status: 500 });

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "earnest-sherbet-5479e1.netlify.app";
  return NextResponse.json({ ok: true, url: `https://${rootDomain}/store/${store.slug}` });
}
