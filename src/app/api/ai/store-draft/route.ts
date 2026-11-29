import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateStoreDraft } from "@/lib/ai/generate-store";

const inputSchema = z.object({ storeId: z.string().uuid(), prompt: z.string().min(20).max(3000) });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a business description of at least 20 characters." }, { status: 400 });
  const { storeId, prompt } = parsed.data;
  const { data: store } = await supabase.from("stores").select("id").eq("id", storeId).eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found" }, { status: 404 });
  try {
    const draft = await generateStoreDraft(prompt);
    const { data: previous } = await supabase.from("store_versions").select("version_number").eq("store_id", storeId).order("version_number", { ascending: false }).limit(1).maybeSingle();
    const nextVersion = (previous?.version_number ?? 0) + 1;
    const { error: saveError } = await supabase.from("store_versions").insert({ owner_id: user.id, store_id: storeId, version_number: nextVersion, content: draft });
    if (saveError) {
      console.error("[ai/store-draft] Failed to save generated draft", {
        code: saveError.code,
        message: saveError.message
      });
      return NextResponse.json({ error: "Draft generated but could not be saved." }, { status: 500 });
    }
    const { error: generationLogError } = await supabase.from("ai_generations").insert({ owner_id: user.id, store_id: storeId, prompt, output: draft, status: "completed" });
    if (generationLogError) {
      console.error("[ai/store-draft] Failed to save generation history", {
        code: generationLogError.code,
        message: generationLogError.message
      });
    }
    return NextResponse.json({ draft, version: nextVersion });
  } catch (error) {
    const details = error instanceof Error
      ? {
          name: error.name,
          message: error.message.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]")
        }
      : { message: String(error) };
    console.error("[ai/store-draft] Generation failed", details);

    const message = error instanceof Error && error.message === "AI_NOT_CONFIGURED"
      ? "AI service is not configured yet."
      : "Could not generate a store draft. Please try again.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
