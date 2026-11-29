import { z } from "zod";

export const storeDraftSchema = z.object({
  storeName: z.string().min(1).max(80),
  tagline: z.string().max(160).default(""),
  description: z.string().max(1000).default(""),
  category: z.string().max(60).default("General"),
  currency: z.string().length(3).default("GMD"),
  theme: z.object({
    style: z.enum(["modern", "minimal", "bold", "elegant", "playful"]).default("modern"),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#155eef"),
    backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#ffffff")
  }),
  sections: z.array(z.object({
    type: z.enum(["hero", "featured-products", "about", "benefits", "testimonials", "contact", "announcement"]),
    title: z.string().max(100).default(""),
    body: z.string().max(500).default(""),
    enabled: z.boolean().default(true)
  })).max(12),
  products: z.array(z.object({
    name: z.string().min(1).max(120),
    description: z.string().max(500).default(""),
    price: z.number().nonnegative().nullable(),
    currency: z.string().length(3).default("GMD"),
    imagePrompt: z.string().max(300).default("")
  })).max(30)
});

export type StoreDraft = z.infer<typeof storeDraftSchema>;