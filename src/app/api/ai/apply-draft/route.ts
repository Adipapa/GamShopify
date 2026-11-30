import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ storeId: z.string().uuid(), versionNumber: z.number().int().positive() });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid draft selection." }, { status: 400 });

  const { storeId, versionNumber } = parsed.data;
  const { data: version } = await supabase.from("store_versions").select("content")
    .eq("store_id", storeId).eq("owner_id", user.id).eq("version_number", versionNumber).maybeSingle();
  if (!version) return NextResponse.json({ error: "Draft not found." }, { status: 404 });

  const content = version.content as Record<string, unknown>;
  const { error } = await supabase.from("stores").update({
    name: String(content.storeName), description: String(content.description),
    theme: content.theme, content, onboarding_step: "publish"
  }).eq("id", storeId).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Could not apply this draft." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
