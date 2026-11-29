import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(5).max(30),
  customerEmail: z.string().email().optional(),
  fulfillmentType: z.enum(["DELIVERY", "PICKUP"]),
  deliveryZoneId: z.string().optional(),
  deliveryAddress: z.string().max(500).optional(),
  customerNote: z.string().max(500).optional(),
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(50) })).min(1).max(30)
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Check your contact and order details." }, { status: 400 });

  const store = await prisma.store.findFirst({ where: { slug, status: "ACTIVE" } });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  let deliveryFee = 0;
  if (parsed.data.fulfillmentType === "DELIVERY") {
    if (!parsed.data.deliveryZoneId || !parsed.data.deliveryAddress?.trim()) {
      return NextResponse.json({ error: "Choose a delivery area and enter your address." }, { status: 400 });
    }
    const zone = await prisma.deliveryZone.findFirst({
      where: { id: parsed.data.deliveryZoneId, storeId: store.id, active: true }
    });
    if (!zone) return NextResponse.json({ error: "That delivery area is unavailable." }, { status: 400 });
    deliveryFee = Number(zone.fee);
  }

  const products = await prisma.product.findMany({
    where: { storeId: store.id, status: "ACTIVE", id: { in: parsed.data.items.map(item => item.productId) } }
  });
  if (products.length !== new Set(parsed.data.items.map(item => item.productId)).size) {
    return NextResponse.json({ error: "One or more products are no longer available." }, { status: 400 });
  }

  const lines: { productId: string; name: string; quantity: number; unitPrice: number }[] = [];
  for (const item of parsed.data.items) {
    const product = products.find(p => p.id === item.productId)!;
    if (product.price === null) return NextResponse.json({ error: "A product is missing a confirmed price. Please contact the store." }, { status: 409 });
    if (product.stock !== null && product.stock < item.quantity) {
      return NextResponse.json({ error: `${product.name} does not have enough stock.` }, { status: 409 });
    }
    lines.push({ productId: product.id, name: product.name, quantity: item.quantity, unitPrice: Number(product.price) });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  try {
    const order = await prisma.$transaction(async tx => {
      for (const line of lines) {
        const product = products.find(p => p.id === line.productId)!;
        if (product.stock !== null) {
          const updated = await tx.product.updateMany({
            where: { id: line.productId, storeId: store.id, stock: { gte: line.quantity } },
            data: { stock: { decrement: line.quantity } }
          });
          if (!updated.count) throw new Error("STOCK_RACE");
        }
      }
      const customer = await tx.customer.create({
        data: { storeId: store.id, name: parsed.data.customerName, phone: parsed.data.customerPhone, email: parsed.data.customerEmail }
      });
      return tx.order.create({
        data: {
          storeId: store.id,
          customerId: customer.id,
          orderNumber: `GS-${randomUUID().slice(0, 8).toUpperCase()}`,
          fulfillmentType: parsed.data.fulfillmentType,
          deliveryZoneId: parsed.data.fulfillmentType === "DELIVERY" ? parsed.data.deliveryZoneId : null,
          deliveryAddress: parsed.data.deliveryAddress,
          customerNote: parsed.data.customerNote,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          currency: store.currency,
          items: { create: lines }
        },
        include: { items: true }
      });
    });
    return NextResponse.json({
      order: {
        id: order.id, orderNumber: order.orderNumber, subtotal: Number(order.subtotal),
        deliveryFee: Number(order.deliveryFee), total: Number(order.total),
        currency: order.currency, paymentStatus: order.paymentStatus
      }
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_RACE") {
      return NextResponse.json({ error: "Stock changed while placing your order. Please review your cart." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not place the order." }, { status: 500 });
  }
}