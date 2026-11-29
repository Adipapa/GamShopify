import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  storeId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  description: z.string().max(500),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/)
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your store details and colours." }, { status: 400 });
  const { storeId, name, description, primaryColor, accentColor, backgroundColor, contentSections } = parsed.data;
  const { data: current } = await supabase.from("stores").select("theme,content").eq("id", storeId).eq("owner_id", user.id).maybeSingle();
  if (!current) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const previous = current.theme && typeof current.theme === "object" ? current.theme as Record<string, unknown> : {};
  const theme = { ...previous, primaryColor, accentColor, backgroundColor };
  const { error } = await supabase.from("stores").update({ name, description, theme }).eq("id", storeId).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Could not save preview changes." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
