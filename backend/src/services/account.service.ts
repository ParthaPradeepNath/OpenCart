import { desc, eq, sql } from "drizzle-orm";

import { db } from "../db/client";
import {
  categories,
  customers,
  orderItems,
  orders,
  products,
  wishlistItems,
} from "../db/schema";
import { imageFields } from "./media.service";

export async function ensureCustomer(sessionUser: SessionUser) {
  const [existing] = await db
    .select()
    .from(customers)
    .where(eq(customers.email, sessionUser.email))
    .limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(customers)
    .values({
      name: sessionUser.name?.trim() || sessionUser.email,
      email: sessionUser.email,
      segment: "retailer",
      tags: ["online-store"],
    })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [row] = await db
    .select()
    .from(customers)
    .where(eq(customers.email, sessionUser.email))
    .limit(1);
  return row;
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
};

export async function wishlistFor(customerId: string) {
  const rows = await db
    .select({
      productId: wishlistItems.productId,
      createdAt: wishlistItems.createdAt,
      slug: products.slug,
      name: products.name,
      priceCents: products.priceCents,
      compareAtCents: products.compareAtCents,
      imageKey: products.imageKey,
      imageUrl: products.imageUrl,
      stock: products.stock,
      rating: products.rating,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(wishlistItems.customerId, customerId))
    .orderBy(desc(wishlistItems.createdAt));
  return rows.map((row) => ({
    ...row,
    ...imageFields(row.imageKey, row.imageUrl),
  }));
}

export async function loadAccount(sessionUser: SessionUser) {
  const customer = await ensureCustomer(sessionUser);

  const rows = customer
    ? await db
        .select({
          id: orders.id,
          orderNo: orders.orderNo,
          createdAt: orders.createdAt,
          status: orders.status,
          paymentStatus: orders.paymentStatus,
          itemCount: sql<number>`count(${orderItems.id})::int`,
          totalCents: orders.totalCents,
          trackingNo: orders.trackingNo,
          carrier: orders.carrier,
        })
        .from(orders)
        .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
        .where(eq(orders.customerId, customer.id))
        .groupBy(orders.id)
        .orderBy(desc(orders.createdAt))
        .limit(50)
    : [];

  const spend = rows
    .filter(
      (row) =>
        row.paymentStatus === "paid" ||
        row.paymentStatus === "partially_refunded"
    )
    .reduce((sum, row) => sum + row.totalCents, 0);
  const open = rows.filter(
    (row) =>
      row.status === "pending_payment" ||
      row.status === "paid" ||
      row.status === "shipped"
  ).length;

  return { customer, rows, spend, open };
}
