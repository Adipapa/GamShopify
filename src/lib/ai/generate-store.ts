import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "@/lib/env";
import { storeDraftJsonSchema, storeDraftSchema } from "./store-schema";

export async function generateStoreDraft(prompt: string) {
  if (!env.GEMINI_API_KEY) throw new Error("AI_NOT_CONFIGURED");
  const ai = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: { responseMimeType: "application/json", responseSchema: storeDraftJsonSchema as never, temperature: 0.55 }
  });
  const result = await model.generateContent([
    "You are a professional e-commerce store designer. Create a safe, structured storefront draft. Never invent actual product prices, stock, phone numbers, payment details, addresses, testimonials or business claims. Suggested products are placeholders and must be labelled as suggestions. Use GMD as the initial market currency context. Do not output code or HTML.",
    "Merchant brief:",
    prompt
  ]);
  const raw = result.response.text();
  const parsed: unknown = JSON.parse(raw);
  return storeDraftSchema.parse(parsed);
}