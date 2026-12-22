import { z } from "zod";

import { CUSTOMER_SEGMENTS, ORDER_STATUSES, PRODUCT_STATUSES } from "./domain";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;

export type Page<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
};

export function pageOf<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number
): Page<T> {
  return {
    items,
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const productInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(160)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and dashes"
    ),
  sku: z.string().trim().min(1, "SKU is required").max(64),
  description: z.string().max(20_000).default(""),
  categoryId: z.string().uuid().nullable().default(null),
  priceCents: z.number().int().min(0).max(100_000_000),
  compareAtCents: z
    .number()
    .int()
    .min(0)
    .max(100_000_000)
    .nullable()
    .default(null),
  costCents: z.number().int().min(0).max(100_000_000).nullable().default(null),
  stock: z.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.number().int().min(0).max(100_000).default(10),
  weightGrams: z.number().int().min(0).max(1_000_000).nullable().default(null),
  status: z.enum(PRODUCT_STATUSES).default("draft"),
  imageUrl: z.string().trim().max(1024).nullable().default(null),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  seoTitle: z.string().trim().max(120).nullable().default(null),
  seoDescription: z.string().trim().max(320).nullable().default(null),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const productListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
  categoryId: z.string().uuid().optional(),
  sort: z
    .enum(["name", "created_at", "price_cents", "stock"])
    .default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const orderListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z.string().optional(),
  channel: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const customerSegmentSchema = z.enum(CUSTOMER_SEGMENTS);

export const isoDaySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const dateRangeQuerySchema = z.object({
  from: isoDaySchema.optional(),
  to: isoDaySchema.optional(),
  preset: z.enum(["7d", "30d", "90d", "12m"]).optional(),
});

export const contentListQuerySchema = z.object({
  status: z.enum(["all", "draft", "published"]).default("all"),
  kind: z.enum(["all", "page", "post"]).default("all"),
  q: z.string().trim().max(120).optional(),
});

export const customerListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
  segment: customerSegmentSchema.optional(),
});

export const discountListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(64).optional(),
  status: z
    .enum(["all", "active", "scheduled", "expired", "disabled"])
    .default("all"),
});

export const invoiceListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(64).optional(),
  status: z.enum(["all", "open", "paid", "void", "refunded"]).default("all"),
});

export const transactionListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(64).optional(),
  from: isoDaySchema.optional(),
  to: isoDaySchema.optional(),
});

export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;
