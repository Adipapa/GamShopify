import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const contentSectionSchema = z.object({
  type: z.string().max(40),
  heading: z.string().max(120).optional(),
  subheading: z.string().max(240).optional(),
  body: z.string().max(1200).optional()
}).passthrough();

const schema = z.object({
  storeId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  description: z.string().max(500),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  contentSections: z.array(contentSectionSchema).max(12).optional(),
  heroImage: z.string().url().max(2048).nullable().optional(),
  atelierHeaderStyle: z.enum(["editorial","centered","compact"]).optional(),
  atelierFooterStyle: z.enum(["dark","brand","light"]).optional(),
  atelierCardStyle: z.enum(["editorial","framed","minimal"]).optional(),
  atelierReviewStyle: z.enum(["stars","pill","minimal"]).optional()
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your store details and colours." }, { status: 400 });

  const { storeId, name, description, primaryColor, accentColor, backgroundColor, contentSections, heroImage, atelierHeaderStyle, atelierFooterStyle, atelierCardStyle, atelierReviewStyle } = parsed.data;
  const { data: current } = await supabase.from("stores").select("theme,content,status").eq("id", storeId).eq("owner_id", user.id).maybeSingle();
  if (!current) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  if (current.status === "suspended") return NextResponse.json({ error: "This store is suspended. Contact Vendora support to request restoration." }, { status: 403 });

  const previousTheme = current.theme && typeof current.theme === "object" ? current.theme as Record<string, unknown> : {};
  const isPremiumTemplate = ["impact", "clean-commerce", "lifestyle", "atelier"].includes(String(previousTheme.template ?? ""));
  if (!isPremiumTemplate && (contentSections !== undefined || heroImage !== undefined)) {
    return NextResponse.json({ error: "Storefront section editing is available with premium templates." }, { status: 403 });
  }
  const theme = isPremiumTemplate
    ? { ...previousTheme, primaryColor, accentColor, backgroundColor, ...(atelierHeaderStyle ? {atelierHeaderStyle} : {}), ...(atelierFooterStyle ? {atelierFooterStyle} : {}), ...(atelierCardStyle ? {atelierCardStyle} : {}), ...(atelierReviewStyle ? {atelierReviewStyle} : {}) }
    : { ...previousTheme, primaryColor: "#3513A6", accentColor: "#FF6B35", backgroundColor: "#F7F3FF" };
  const update: Record<string, unknown> = { name, description, theme };
  if (contentSections !== undefined || heroImage !== undefined) {
    const previousContent = current.content && typeof current.content === "object" ? current.content as Record<string, unknown> : {};
    update.content = {
      ...previousContent,
      ...(contentSections !== undefined ? { sections: contentSections } : {}),
      ...(heroImage !== undefined ? { heroImage } : {})
    };
  }

  const { error } = await supabase.from("stores").update(update).eq("id", storeId).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Could not save preview changes." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
