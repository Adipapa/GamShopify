import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("https://vendora.gm"),
  NEXT_PUBLIC_ROOT_DOMAIN: z.string().default("vendora.gm"),
  PLATFORM_ADMIN_EMAILS: z.string().default(""),
  MODEMPAY_API_BASE_URL: z.string().url().default("https://api.modempay.com/v1"),
  MODEMPAY_SECRET_KEY: z.string().optional(),
  MODEMPAY_WEBHOOK_SECRET: z.string().optional(),
  MODEMPAY_PLATFORM_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default("mailto:support@vendora.gm"),
});

export const env = schema.parse(process.env);
export const platformAdminEmails = env.PLATFORM_ADMIN_EMAILS.split(",").map(v => v.trim().toLowerCase()).filter(Boolean);