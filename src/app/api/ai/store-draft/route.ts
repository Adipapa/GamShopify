import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";

const inputSchema = z.object({ storeId: z.string().uuid(), prompt: z.string().min(20).max(3000) });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a business description of at least 20 characters." }, { status: 400 });
  if (!env.SUPABASE_SERVICE_ROLE_KEY || !env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ error: "Background AI service is not configured." }, { status: 503 });
  }

  const { storeId, prompt } = parsed.data;
  const { data: store } = await supabase.from("stores").select("id")
    .eq("id", storeId).eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  const { data: job, error: jobError } = await supabase.from("ai_generations")
    .insert({ owner_id: user.id, store_id: storeId, prompt, status: "pending", progress_stage: "queued", progress_message: "Your request is queued" })
    .select("id").single();
  if (jobError || !job) {
    console.error("[ai/store-draft] Failed to create generation job", { code: jobError?.code, message: jobError?.message });
    return NextResponse.json({ error: "Could not start store generation. Please try again." }, { status: 500 });
  }

  try {
    const backgroundUrl = new URL("/.netlify/functions/store-draft-background", request.url);
    const jobPayload = JSON.stringify({ jobId: job.id, storeId, ownerId: user.id, prompt });
    const signature = createHmac("sha256", env.SUPABASE_SERVICE_ROLE_KEY).update(jobPayload).digest("hex");
    const dispatch = await fetch(backgroundUrl, {
      method: "POST", headers: { "Content-Type": "application/json", "x-gamshopify-job-signature": signature },
      body: jobPayload, cache: "no-store"
    });
    if (!dispatch.ok && dispatch.status !== 202) throw new Error(`Background worker returned HTTP ${dispatch.status}`);
  } catch (error) {
    console.error("[ai/store-draft] Failed to dispatch background job", { jobId: job.id, message: error instanceof Error ? error.message : String(error) });
    await supabase.from("ai_generations").update({
      status: "failed", error_message: "Could not start AI generation. Please try again.",
      completed_at: new Date().toISOString(), progress_stage: "failed", progress_message: "Could not start AI generation"
    }).eq("id", job.id);
    return NextResponse.json({ error: "Could not start AI generation. Please try again." }, { status: 503 });
  }
  return NextResponse.json({ jobId: job.id, status: "pending" }, { status: 202 });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const jobId = new URL(request.url).searchParams.get("jobId");
  if (!jobId || !z.string().uuid().safeParse(jobId).success) return NextResponse.json({ error: "A valid job ID is required." }, { status: 400 });

  const { data: job, error } = await supabase.from("ai_generations")
    .select("id,status,output,version_number,error_message,progress_stage,progress_message")
    .eq("id", jobId).eq("owner_id", user.id).maybeSingle();
  if (error) {
    console.error("[ai/store-draft] Failed to read generation job", { code: error.code, message: error.message });
    return NextResponse.json({ error: "Could not check generation status." }, { status: 500 });
  }
  if (!job) return NextResponse.json({ error: "Generation job not found." }, { status: 404 });
  return NextResponse.json({
    jobId: job.id, status: job.status, draft: job.output, version: job.version_number,
    error: job.error_message, progressStage: job.progress_stage, progressMessage: job.progress_message
  });
}
