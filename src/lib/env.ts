import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_ROOT_DOMAIN: z.string().default("localhost:3000"),
  PLATFORM_ADMIN_EMAILS: z.string().default(""),
  MODEMPAY_API_BASE_URL: z.string().url().default("https://api.modempay.com/v1"),
  MODEMPAY_SECRET_KEY: z.string().optional(),
  MODEMPAY_PLATFORM_WEBHOOK_SECRET: z.string().optional(),
  MODEMPAY_PLATFORM_FEE_BPS: z.coerce.number().int().min(0).max(10000).default(100),
  MODEMPAY_PLATFORM_FEE_CAP: z.string().optional()
});

export const env = schema.parse(process.env);
export const platformAdminEmails = env.PLATFORM_ADMIN_EMAILS.split(",").map(v => v.trim().toLowerCase()).filter(Boolean);