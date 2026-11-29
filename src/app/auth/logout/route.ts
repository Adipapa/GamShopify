import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) console.error("[auth/logout] Sign out failed", error.message);
  } catch (error) {
    console.error("[auth/logout] Sign out setup failed", error instanceof Error ? error.message : "Unknown error");
  }
  return NextResponse.redirect(new URL("/", request.url), 303);
}
