import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../env";
import { storeDraftJsonSchema, storeDraftSchema } from "./store-schema";

const RETRY_DELAYS_MS = [2_000, 5_000];

function isRetryableProviderError(error: unknown) {
  const candidate = error as { status?: unknown; message?: unknown };
  const status = Number(candidate?.status);
  const message = typeof candidate?.message === "string" ? candidate.message : String(error);
  return status === 429 || status === 503 || message.includes("[429") || message.includes("[503");
}
function wait(ms: number) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function generateContentWithRetry(
  model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>,
  contents: string[],
  timeoutMs: number
) {
  const deadline = Date.now() + timeoutMs;
  for (let attempt = 0; ; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw new Error("AI_GENERATION_TIMEOUT");
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        model.generateContent(contents, { timeout: remainingMs }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("AI_GENERATION_TIMEOUT")), remainingMs);
        })
      ]);
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt];
      if ((error instanceof Error && error.message === "AI_GENERATION_TIMEOUT") || Date.now() >= deadline - 250) {
        throw new Error("AI_GENERATION_TIMEOUT");
      }
      if (delay === undefined || !isRetryableProviderError(error) || Date.now() + delay >= deadline) throw error;
      await wait(delay);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

export async function generateStoreDraft(
  prompt: string,
  timeoutMs = 600_000,
  onStage?: (stage: "generating" | "validating") => void | Promise<void>
) {
  if (!env.GEMINI_API_KEY) throw new Error("AI_NOT_CONFIGURED");
  const ai = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: storeDraftJsonSchema as never, temperature: 0.55 }
  });
  await onStage?.("generating");
  const result = await generateContentWithRetry(model, [
    "You are a professional e-commerce store designer. Create a safe, structured storefront draft. Never invent actual product prices, stock, phone numbers, payment details, addresses, testimonials or business claims. Suggested products are placeholders and must be labelled as suggestions. Use GMD as the initial market currency context. Do not output code or HTML.",
    "Merchant brief:",
    prompt
  ], timeoutMs);
  await onStage?.("validating");
  const raw = result.response.text();
  const parsed: unknown = JSON.parse(raw);
  return storeDraftSchema.parse(parsed);
}
