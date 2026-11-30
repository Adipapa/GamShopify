import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { platformAdminEmails } from "@/lib/env";

const schema = z.object({
  email: z.string().trim().email().max(254),
  fullName: z.string().trim().max(100).default(""),
  businessName: z.string().trim().max(120).default(""),
  phone: z.string().trim().max(40).default(""),
  accountStatus: z.enum(["active", "suspended"])
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user: actor } } = await supabase.auth.getUser();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!actor.email || !platformAdminEmails.includes(actor.email.toLowerCase())) {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the user details and try again." }, { status: 400 });
  if (actor.id === id && parsed.data.accountStatus === "suspended") {
    return NextResponse.json({ error: "You cannot suspend your own Super Admin account." }, { status: 400 });
  }
  // Preserve the configured Super Admin identity to avoid accidental lockout.
  if (actor.id === id && parsed.data.email.toLowerCase() !== actor.email?.toLowerCase()) {
    return NextResponse.json({ error: "You cannot change your own Super Admin email here because platform access is controlled by PLATFORM_ADMIN_EMAILS." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: targetResult, error: targetError } = await admin.auth.admin.getUserById(id);
  if (targetError || !targetResult.user) return NextResponse.json({ error: "User account not found." }, { status: 404 });

  const currentMetadata = targetResult.user.user_metadata ?? {};
  const { data: updatedResult, error: updateError } = await admin.auth.admin.updateUserById(id, {
    email: parsed.data.email,
    email_confirm: true,
    user_metadata: { ...currentMetadata, full_name: parsed.data.fullName },
    ban_duration: parsed.data.accountStatus === "suspended" ? "876000h" : "none"
  });
  if (updateError || !updatedResult.user) {
    return NextResponse.json({ error: updateError?.message ?? "Could not update authentication account." }, { status: 400 });
  }

  if (parsed.data.businessName) {
    const { error: merchantError } = await admin.from("merchants").upsert({
      owner_id: id,
      business_name: parsed.data.businessName,
      phone: parsed.data.phone || null,
      country_code: "GM"
    }, { onConflict: "owner_id" });
    if (merchantError) return NextResponse.json({ error: "Account updated, but the business profile could not be saved: " + merchantError.message }, { status: 500 });
  } else {
    const { error: merchantError } = await admin.from("merchants").update({
      phone: parsed.data.phone || null
    }).eq("owner_id", id);
    if (merchantError) return NextResponse.json({ error: "Account updated, but the phone number could not be saved." }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_id: actor.id,
    action: "admin.user.updated",
    target_type: "auth_user",
    target_id: id,
    details: {
      email: parsed.data.email,
      full_name: parsed.data.fullName,
      business_name: parsed.data.businessName,
      account_status: parsed.data.accountStatus
    }
  });

  return NextResponse.json({ ok: true, user: {
    id: updatedResult.user.id,
    email: updatedResult.user.email,
    email_confirmed_at: updatedResult.user.email_confirmed_at,
    banned_until: updatedResult.user.banned_until
  } });
}
