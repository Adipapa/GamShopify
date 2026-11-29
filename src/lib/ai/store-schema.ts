import { z } from "zod";

const sectionSchema = z.object({
  type: z.enum(["hero","featured_products","categories","text","image_banner","testimonials","contact","faq","newsletter"]),
  heading: z.string().max(120).optional(),
  subheading: z.string().max(240).optional(),
  body: z.string().max(1200).optional(),
  imagePrompt: z.string().max(300).optional(),
  productIds: z.array(z.string().uuid()).max(24).optional(),
  settings: z.record(z.string(), z.unknown()).default({})
});

export const storeDraftSchema = z.object({
  storeName: z.string().min(2).max(80),
  tagline: z.string().max(140),
  description: z.string().max(500),
  businessCategory: z.string().max(80),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    fontStyle: z.enum(["modern","classic","playful","minimal"])
  }),
  navigation: z.array(z.object({ label: z.string().max(40), href: z.string().max(100) })).max(8),
  sections: z.array(sectionSchema).min(1).max(12),
  suggestedProducts: z.array(z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(300),
    category: z.string().max(60)
  })).max(12)
});
export type StoreDraft = z.infer<typeof storeDraftSchema>;

export const storeDraftJsonSchema = {
  type: "object",
  properties: {
    storeName: { type: "string" }, tagline: { type: "string" }, description: { type: "string" },
    businessCategory: { type: "string" },
    theme: { type: "object", properties: { primaryColor: { type: "string" }, accentColor: { type: "string" }, backgroundColor: { type: "string" }, fontStyle: { type: "string", enum: ["modern","classic","playful","minimal"] } }, required: ["primaryColor","accentColor","backgroundColor","fontStyle"] },
    navigation: { type: "array", items: { type: "object", properties: { label: { type: "string" }, href: { type: "string" } }, required: ["label","href"] } },
    sections: { type: "array", items: { type: "object", properties: { type: { type: "string", enum: ["hero","featured_products","categories","text","image_banner","testimonials","contact","faq","newsletter"] }, heading: { type: "string" }, subheading: { type: "string" }, body: { type: "string" }, imagePrompt: { type: "string" }, productIds: { type: "array", items: { type: "string" } }, settings: { type: "object" } }, required: ["type"] } },
    suggestedProducts: { type: "array", items: { type: "object", properties: { name: { type: "string" }, description: { type: "string" }, category: { type: "string" } }, required: ["name","description","category"] } }
  },
  required: ["storeName","tagline","description","businessCategory","theme","navigation","sections","suggestedProducts"]
} as const;