import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).min(3).max(48),
  description: z.string().max(500),
  continueSetup: z.boolean().optional()
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your store details." }, { status: 400 });

  const { name, slug, description, continueSetup } = parsed.data;
  const { data: existing } = await supabase.from("stores").select("id")
    .eq("owner_id", user.id).maybeSingle();

  const values: Record<string, string> = { name, slug, description };
  if (continueSetup) values.onboarding_step = "template_selection";

  const result = existing
    ? await supabase.from("stores").update(values).eq("id", existing.id).eq("owner_id", user.id)
    : await supabase.from("stores").insert({ owner_id: user.id, ...values, currency: "GMD", status: "draft", ...(continueSetup ? { onboarding_step: "template_selection" } : {}) });

  if (result.error) {
    return NextResponse.json({
      error: result.error.code === "23505" ? "That store address is already taken." : "Could not save store details."
    }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
