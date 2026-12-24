import {
  EXPRESS_SHIPPING_CENTS,
  type PaymentMethod,
  type ShippingMethod,
  type StoreOrderView,
  type StoreProduct,
} from "@opencart/shared";
import { fromNodeHeaders } from "better-auth/node";
import { asc, eq, sql } from "drizzle-orm";
import type { FastifyRequest } from "fastify";

import { auth } from "../auth";
import {
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_FROM_CENTS,
} from "../constants/store";
import { db } from "../db/client";
import {
  categories,
  customers,
  discounts,
  invoices,
  orderEvents,
  orderItems,
  orders,
  products,
} from "../db/schema";
import { matchesOrderToken } from "../utils/order-number";
import { imageFields } from "./media.service";

export const productColumns = {
  id: products.id,
  sku: products.sku,
  name: products.name,
  slug: products.slug,
  description: products.description,
  priceCents: products.priceCents,
  compareAtCents: products.compareAtCents,
  stock: products.stock,
  rating: products.rating,
  tags: products.tags,
  imageKey: products.imageKey,
  imageUrl: products.imageUrl,
  seoTitle: products.seoTitle,
  seoDescription: products.seoDescription,
  categoryName: categories.name,
  categorySlug: categories.slug,
};

export type ProductRow = {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  rating: number;
  tags: string[];
  imageKey: string | null;
  imageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryName: string | null;
  categorySlug: string | null;
};

export function toProduct(row: ProductRow): StoreProduct {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    description: row.description,
    priceCents: row.priceCents,
    compareAtCents: row.compareAtCents,
    stock: row.stock,
    rating: row.rating,
    tags: row.tags,
    ...imageFields(row.imageKey, row.imageUrl),
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    category:
      row.categoryName && row.categorySlug
        ? { name: row.categoryName, slug: row.categorySlug }
        : null,
  };
}

export function shippingFor(method: ShippingMethod, subtotalCents: number) {
  if (method === "express") return EXPRESS_SHIPPING_CENTS;
  return subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}

export async function nextOrderNo() {
  const result = await db.execute(sql`
    select coalesce(max(nullif(regexp_replace(order_no, '\\D', '', 'g'), '')::int), 10000) as max
    from orders
  `);
  const rows =
    (result as unknown as { rows?: { max: number | string }[] }).rows ??
    (result as unknown as { max: number | string }[]);
  const value = Array.isArray(rows) ? rows[0]?.max : undefined;
  return `#${Number(value ?? 10000) + 1}`;
}

export type CouponOutcome =
  | { valid: true; code: string; discountCents: number; freeShipping: boolean }
  | { valid: false; code: string; message: string };

export async function evaluateCoupon(
  codeInput: string,
  subtotalCents: number
): Promise<CouponOutcome> {
  const code = codeInput.trim().toUpperCase();
  const [discount] = await db
    .select()
    .from(discounts)
    .where(eq(discounts.code, code))
    .limit(1);
  const now = new Date();
  const invalid =
    !discount ||
    !discount.enabled ||
    discount.startsAt > now ||
    (discount.endsAt !== null && discount.endsAt < now) ||
    (discount.usageLimit !== null &&
      discount.usedCount >= discount.usageLimit) ||
    subtotalCents < discount.minSpendCents;

  if (invalid || !discount) {
    return {
      valid: false,
      code,
      message: `Code ${code} can’t be used on this bag`,
    };
  }

  if (discount.type === "percent") {
    return {
      valid: true,
      code,
      discountCents: Math.round((subtotalCents * discount.value) / 100),
      freeShipping: false,
    };
  }
  if (discount.type === "fixed") {
    return {
      valid: true,
      code,
      discountCents: Math.min(discount.value, subtotalCents),
      freeShipping: false,
    };
  }
  return { valid: true, code, discountCents: 0, freeShipping: true };
}

export async function orderView(
  orderNo: string
): Promise<StoreOrderView | null> {
  const [row] = await db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      createdAt: orders.createdAt,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      subtotalCents: orders.subtotalCents,
      shippingCents: orders.shippingCents,
      taxCents: orders.taxCents,
      totalCents: orders.totalCents,
      shippingAddress: orders.shippingAddress,
      carrier: orders.carrier,
      trackingNo: orders.trackingNo,
      paidAt: orders.paidAt,
      shippedAt: orders.shippedAt,
      deliveredAt: orders.deliveredAt,
      customerName: customers.name,
      customerEmail: customers.email,
    })
    .from(orders)
    .leftJoin(customers, eq(customers.id, orders.customerId))
    .where(eq(orders.orderNo, orderNo))
    .limit(1);

  if (!row) return null;

  const [items, events, invoice] = await Promise.all([
    db
      .select({
        productId: orderItems.productId,
        slug: products.slug,
        name: orderItems.name,
        sku: orderItems.sku,
        qty: orderItems.qty,
        unitPriceCents: orderItems.unitPriceCents,
        stock: sql<number>`coalesce(${products.stock}, 0)`,
        imageKey: products.imageKey,
        imageUrl: products.imageUrl,
      })
      .from(orderItems)
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, row.id)),
    db
      .select({
        type: orderEvents.type,
        message: orderEvents.message,
        payload: orderEvents.payload,
        createdAt: orderEvents.createdAt,
      })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, row.id))
      .orderBy(asc(orderEvents.createdAt)),
    db
      .select({ invoiceNo: invoices.invoiceNo, issuedAt: invoices.issuedAt })
      .from(invoices)
      .where(eq(invoices.orderId, row.id))
      .limit(1),
  ]);

  const paymentEvent = [...events]
    .reverse()
    .find((event) => event.type === "payment");
  const paymentPayload = (paymentEvent?.payload ?? null) as {
    method?: PaymentMethod;
  } | null;
  const createdEvent = events.find((event) => event.type === "created");
  const createdPayload = (createdEvent?.payload ?? null) as {
    shippingMethod?: ShippingMethod;
  } | null;

  return {
    orderNo: row.orderNo,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    paymentStatus: row.paymentStatus,
    paymentMethod: paymentPayload?.method ?? null,
    shippingMethod:
      createdPayload?.shippingMethod ??
      (row.shippingCents >= EXPRESS_SHIPPING_CENTS ? "express" : "standard"),
    subtotalCents: row.subtotalCents,
    shippingCents: row.shippingCents,
    taxCents: row.taxCents,
    discountCents: Math.max(
      row.subtotalCents + row.shippingCents - row.totalCents,
      0
    ),
    totalCents: row.totalCents,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    shippingAddress: row.shippingAddress,
    carrier: row.carrier,
    trackingNo: row.trackingNo,
    paidAt: row.paidAt?.toISOString() ?? null,
    shippedAt: row.shippedAt?.toISOString() ?? null,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
    items: items.map((item) => {
      const { imageUrl, imageSrcSet } = imageFields(
        item.imageKey,
        item.imageUrl
      );
      return {
        productId: item.productId,
        slug: item.slug,
        name: item.name,
        sku: item.sku,
        qty: item.qty,
        unitPriceCents: item.unitPriceCents,
        stock: item.stock,
        imageUrl,
        imageSrcSet,
      };
    }),
    invoiceNo: invoice[0]?.invoiceNo ?? null,
    invoiceIssuedAt: invoice[0]?.issuedAt?.toISOString() ?? null,
    events: events.map((event) => ({
      type: event.type,
      message: event.message,
      createdAt: event.createdAt.toISOString(),
    })),
  };
}

export async function viewableOrder(request: FastifyRequest, orderNo: string) {
  const view = await orderView(orderNo);
  if (!view) return null;

  const token = (request.query as { t?: string }).t;
  if (matchesOrderToken(orderNo, token)) return view;

  const session = await auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  });
  const email = session?.user?.email?.toLowerCase();
  if (email && view.customerEmail && email === view.customerEmail.toLowerCase())
    return view;

  const role = session?.user?.role ?? request.sessionUser?.role;
  if (role && role !== "customer") return view;

  return null;
}

export const recentCheckouts = new Map<
  string,
  { orderNo: string; token: string; expiresAt: number }
>();
