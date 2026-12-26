import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const allowed = new Map([["image/jpeg","jpg"],["image/png","png"],["image/webp","webp"],["image/avif","avif"]]);

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const form = await request.formData();
  const storeId = String(form.get("storeId") ?? "");
  const file = form.get("image");
  if (!/^[0-9a-f-]{36}$/i.test(storeId) || !(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a hero image to upload." }, { status: 400 });
  }
  if (!allowed.has(file.type) || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "Use JPG, PNG, WebP or AVIF up to 5 MB." }, { status: 400 });
  }

  const { data: store } = await supabase.from("stores").select("id,theme").eq("id", storeId).eq("owner_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const theme = store.theme && typeof store.theme === "object" ? store.theme as Record<string, unknown> : {};
  if (!["impact", "clean-commerce", "lifestyle", "atelier"].includes(String(theme.template ?? ""))) return NextResponse.json({ error: "Hero image editing is available with premium templates." }, { status: 403 });

  const admin = createAdminClient();
  const path = user.id + "/" + storeId + "/hero/" + crypto.randomUUID() + "." + allowed.get(file.type);
  const { error } = await admin.storage.from("store-media").upload(path, Buffer.from(await file.arrayBuffer()), {
    contentType: file.type, upsert: false, cacheControl: "3600"
  });
  if (error) return NextResponse.json({ error: "Hero image upload failed. Please try again." }, { status: 500 });

  const url = admin.storage.from("store-media").getPublicUrl(path).data.publicUrl;
  return NextResponse.json({ ok: true, url });
}
