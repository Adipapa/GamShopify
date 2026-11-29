import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "@/lib/env";
import { storeDraftJsonSchema, storeDraftSchema } from "./store-schema";

const RETRY_DELAYS_MS = [2_000, 5_000];

function isRetryableProviderError(error: unknown) {
  const candidate = error as { status?: unknown; message?: unknown };
  const status = Number(candidate?.status);
  const message = typeof candidate?.message === "string" ? candidate.message : String(error);
  return status === 429 || status === 503 || /\[(?:429|503)\b/.test(message);
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateContentWithRetry(
  model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>,
  contents: string[]
) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await model.generateContent(contents);
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isRetryableProviderError(error)) {
        throw error;
      }
      await wait(delay);
    }
  }
}

export async function generateStoreDraft(prompt: string) {
  if (!env.GEMINI_API_KEY) throw new Error("AI_NOT_CONFIGURED");
  const ai = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: storeDraftJsonSchema as never, temperature: 0.55 }
  });
  const result = await generateContentWithRetry(model, [
    "You are a professional e-commerce store designer. Create a safe, structured storefront draft. Never invent actual product prices, stock, phone numbers, payment details, addresses, testimonials or business claims. Suggested products are placeholders and must be labelled as suggestions. Use GMD as the initial market currency context. Do not output code or HTML.",
    "Merchant brief:",
    prompt
  ]);
  const raw = result.response.text();
  const parsed: unknown = JSON.parse(raw);
  return storeDraftSchema.parse(parsed);
}