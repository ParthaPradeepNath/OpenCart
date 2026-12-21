import type { ProductListItem } from "@opencart/shared";
import {
  pageOf,
  productInputSchema,
  productListQuerySchema,
} from "@opencart/shared";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { FastifyInstance } from "fastify";

import { db } from "../db/client";
import { categories, orderItems, products } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";

export const SORT_COLUMNS = {
  name: products.name,
  created_at: products.createdAt,
  price_cents: products.priceCents,
  stock: products.stock,
} as const;

export const orderItemAlias = alias(orderItems, "oi");
