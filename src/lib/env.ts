import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_ROOT_DOMAIN: z.string().default("localhost:3000"),
  PLATFORM_ADMIN_EMAILS: z.string().default(""),
  WAVE_API_BASE_URL: z.string().url().optional().or(z.literal("")),
  WAVE_API_TOKEN: z.string().optional(),
  WAVE_WEBHOOK_SECRET: z.string().optional()
});

export const env = schema.parse(process.env);
export const platformAdminEmails = env.PLATFORM_ADMIN_EMAILS.split(",").map(v => v.trim().toLowerCase()).filter(Boolean);