import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { generateStoreDraft } from "../../src/lib/ai/generate-store";

const GENERATION_TIMEOUT_MS = 600_000;

type JobPayload = {
  jobId: string;
  storeId: string;
  ownerId: string;
  prompt: string;
};

function safeError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted]").slice(0, 500);
}

export const handler = async (event: {
  body?: string | null;
  headers: Record<string, string | undefined>;
}) => {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const rawBody = event.body ?? "";
  const suppliedSignature = event.headers["x-gamshopify-job-signature"];

  if (!serviceKey || !supabaseUrl || !suppliedSignature) {
    console.error("[ai/store-draft-background] Unauthorized or missing server configuration");
    return { statusCode: 401, body: "Unauthorized" };
  }

  const expectedSignature = createHmac("sha256", serviceKey).update(rawBody).digest("hex");
  const suppliedBuffer = Buffer.from(suppliedSignature, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    console.error("[ai/store-draft-background] Invalid job signature");
    return { statusCode: 401, body: "Unauthorized" };
  }

  let payload: JobPayload;
  try {
    payload = JSON.parse(rawBody) as JobPayload;
    if (!payload.jobId || !payload.storeId || !payload.ownerId || !payload.prompt) throw new Error("Invalid job payload");
  } catch {
    return { statusCode: 400, body: "Invalid job payload" };
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data: job, error: jobError } = await supabase
    .from("ai_generations")
    .select("id,store_id,owner_id,status")
    .eq("id", payload.jobId)
    .eq("store_id", payload.storeId)
    .eq("owner_id", payload.ownerId)
    .maybeSingle();

  if (jobError || !job || job.status !== "pending") {
    console.error("[ai/store-draft-background] Job not found or not pending", { jobId: payload.jobId, code: jobError?.code });
    return { statusCode: 200, body: "Job ignored" };
  }

  const setProgress = async (stage: string, message: string) => {
    const { error } = await supabase.from("ai_generations")
      .update({ progress_stage: stage, progress_message: message })
      .eq("id", payload.jobId)
      .eq("status", "pending");
    if (error) throw new Error("Could not update generation progress.");
  };

  try {
    await setProgress("connecting", "Connecting to the AI service");
    await setProgress("analysing", "Analysing your business description");
    const draft = await generateStoreDraft(payload.prompt, GENERATION_TIMEOUT_MS, async (stage) => {
      if (stage === "generating") await setProgress("generating", "Generating your store design and content");
      if (stage === "validating") await setProgress("validating", "Checking and validating the generated store draft");
    });

    await setProgress("saving", "Saving your store draft");
    const { data: previous, error: previousError } = await supabase
      .from("store_versions")
      .select("version_number")
      .eq("store_id", payload.storeId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (previousError) throw new Error("Could not read the previous store version.");

    const nextVersion = (previous?.version_number ?? 0) + 1;
    const { error: versionError } = await supabase.from("store_versions").insert({
      owner_id: payload.ownerId, store_id: payload.storeId, version_number: nextVersion, content: draft
    });
    if (versionError) {
      console.error("[ai/store-draft-background] Failed to save draft version", { jobId: payload.jobId, code: versionError.code, message: versionError.message });
      throw new Error("Draft was generated but could not be saved.");
    }

    const { error: completeError } = await supabase.from("ai_generations")
      .update({
        output: draft, status: "completed", version_number: nextVersion,
        error_message: null, completed_at: new Date().toISOString(),
        progress_stage: "completed", progress_message: "Your store draft is ready"
      })
      .eq("id", payload.jobId).eq("status", "pending");
    if (completeError) throw new Error("Could not save generation status.");
  } catch (error) {
    const details = safeError(error);
    console.error("[ai/store-draft-background] Generation failed", { jobId: payload.jobId, message: details });
    const userMessage = details === "AI_GENERATION_TIMEOUT"
      ? "AI generation exceeded the 10-minute limit. Please try again."
      : details === "AI_NOT_CONFIGURED"
        ? "AI service is not configured yet."
        : "Could not generate your store draft. Please try again.";
    await supabase.from("ai_generations").update({
      status: "failed", error_message: userMessage, completed_at: new Date().toISOString(),
      progress_stage: "failed", progress_message: userMessage
    }).eq("id", payload.jobId).eq("status", "pending");
  }

  return { statusCode: 200, body: "Job processed" };
};
