import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("https://loquacious-jalebi-c4b90c.netlify.app"),
  NEXT_PUBLIC_ROOT_DOMAIN: z.string().default("loquacious-jalebi-c4b90c.netlify.app"),
  PLATFORM_ADMIN_EMAILS: z.string().default(""),
  MODEMPAY_API_BASE_URL: z.string().url().default("https://api.modempay.com/v1"),
  MODEMPAY_SECRET_KEY: z.string().optional(),
  MODEMPAY_WEBHOOK_SECRET: z.string().optional(),
  MODEMPAY_PLATFORM_WEBHOOK_SECRET: z.string().optional(),
});

export const env = schema.parse(process.env);
export const platformAdminEmails = env.PLATFORM_ADMIN_EMAILS.split(",").map(v => v.trim().toLowerCase()).filter(Boolean);