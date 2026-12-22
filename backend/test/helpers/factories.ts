import { randomUUID } from "node:crypto";

import { db } from "../../src/db/client";
import {
  categories,
  customers,
  discounts,
  orderItems,
  orders,
  products,
} from "../../src/db/schema";

const tag = () => randomUUID().slice(0, 8);

export async function createCategory(
  overrides: Partial<typeof categories.$inferInsert> = {}
) {
  const id = tag();
  const [row] = await db
    .insert(categories)
    .values({ name: `Category ${id}`, slug: `category-${id}`, ...overrides })
    .returning();
  return row!;
}

export async function createProduct(
  overrides: Partial<typeof products.$inferInsert> = {}
) {
  const id = tag();
  const [row] = await db
    .insert(products)
    .values({
      name: `Product ${id}`,
      sku: `SKU-${id}`,
      slug: `product-${id}`,
      priceCents: 50_000,
      stock: 10,
      status: "active",
      ...overrides,
    })
    .returning();
  return row!;
}

export async function createCustomer(
  overrides: Partial<typeof customers.$inferInsert> = {}
) {
  const id = tag();
  const [row] = await db
    .insert(customers)
    .values({
      name: `Customer ${id}`,
      email: `customer-${id}@test.local`,
      ...overrides,
    })
    .returning();
  return row!;
}

export async function createOrder(
  overrides: Partial<typeof orders.$inferInsert> = {}
) {
  const id = tag();
  const [row] = await db
    .insert(orders)
    .values({
      orderNo: `#T${Number.parseInt(id.slice(0, 6), 16)}`,
      subtotalCents: 100_000,
      totalCents: 100_000,
      ...overrides,
    })
    .returning();
  return row!;
}

export async function addOrderItem(
  orderId: string,
  overrides: Partial<typeof orderItems.$inferInsert> = {}
) {
  const [row] = await db
    .insert(orderItems)
    .values({
      orderId,
      name: "Test item",
      sku: `ITEM-${tag()}`,
      qty: 1,
      unitPriceCents: 50_000,
      ...overrides,
    })
    .returning();
  return row!;
}

export async function createDiscount(
  overrides: Partial<typeof discounts.$inferInsert> = {}
) {
  const id = tag().toUpperCase();
  const [row] = await db
    .insert(discounts)
    .values({
      code: `SAVE${id}`,
      type: "percent",
      value: 10,
      startsAt: new Date(Date.now() - 60_000),
      ...overrides,
    })
    .returning();
  return row!;
}
