import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getMerchantStore } from "@/lib/auth/merchant";

const createSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  price: z.number().nonnegative().nullable(),
  currency: z.string().length(3).default("GMD"),
  stock: z.number().int().nonnegative().nullable().optional(),
  imageUrl: z.string().url().optional()
});

export async function GET(request: Request) {
  const storeId = new URL(request.url).searchParams.get("storeId") ?? "";
  const access = await getMerchantStore(storeId);
  if (!access) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  const products = await prisma.product.findMany({ where: { storeId }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid product details." }, { status: 400 });
  const input = parsed.data;
  const access = await getMerchantStore(input.storeId);
  if (!access || !["OWNER", "ADMIN", "MANAGER"].includes(access.role)) return NextResponse.json({ error: "Store not found or access denied." }, { status: 404 });
  const baseSlug = input.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "product";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;
  const product = await prisma.product.create({
    data: { storeId: input.storeId, name: input.name, slug, description: input.description, price: input.price, currency: input.currency, stock: input.stock, imageUrl: input.imageUrl, status: "DRAFT" }
  });
  return NextResponse.json({ product }, { status: 201 });
}