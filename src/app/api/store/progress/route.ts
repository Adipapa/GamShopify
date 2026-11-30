import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ prompt: z.string().max(3000) });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid store brief." }, { status: 400 });

  const { error } = await supabase.from("stores")
    .update({ onboarding_prompt: parsed.data.prompt })
    .eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Could not save your progress." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
