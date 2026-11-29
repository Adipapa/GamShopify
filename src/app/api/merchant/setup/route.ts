import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  businessName: z.string().trim().min(2).max(100),
  storeName: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(50).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  country: z.string().length(2).default("GM"),
  currency: z.string().length(3).default("GMD"),
  config: z.record(z.string(), z.unknown()).optional()
});

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) return NextResponse.json({ error: "Please log in before creating a store." }, { status: 401 });
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Check your business name, store name and store URL." }, { status: 400 });
    const input = parsed.data;
    const existing = await prisma.store.findUnique({ where: { slug: input.slug } });
    if (existing) return NextResponse.json({ error: "That store address is already taken. Choose another." }, { status: 409 });

    const result = await prisma.$transaction(async tx => {
      const dbUser = await tx.user.upsert({
        where: { authId: user.id },
        update: { email: user.email!, fullName: String(user.user_metadata?.full_name ?? "") },
        create: { authId: user.id, email: user.email!, fullName: String(user.user_metadata?.full_name ?? "") }
      });
      const merchant = await tx.merchant.create({
        data: {
          name: input.businessName, country: input.country,
          members: { create: { userId: dbUser.id, role: "OWNER" } },
          stores: { create: { name: input.storeName, slug: input.slug, country: input.country, currency: input.currency, config: (input.config ?? {}) as Prisma.InputJsonValue, status: "DRAFT" } },
          subscription: { create: { planCode: "trial", status: "TRIALING", trialStartsAt: new Date(), trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) } }
        },
        include: { stores: true }
      });
      return { merchantId: merchant.id, store: merchant.stores[0] };
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That store address is already in use." }, { status: 409 });
    return NextResponse.json({ error: "Could not create your merchant workspace." }, { status: 500 });
  }
}