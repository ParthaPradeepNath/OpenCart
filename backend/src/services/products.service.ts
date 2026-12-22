import { alias } from "drizzle-orm/pg-core";

import { orderItems, products } from "../db/schema";

export const SORT_COLUMNS = {
  name: products.name,
  created_at: products.createdAt,
  price_cents: products.priceCents,
  stock: products.stock,
} as const;

export const orderItemAlias = alias(orderItems, "oi");
