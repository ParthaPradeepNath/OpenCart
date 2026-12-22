import { z } from "zod";

export const catalogQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  sort: z
    .enum([
      "featured",
      "best-selling",
      "newest",
      "price-asc",
      "price-desc",
      "rating",
    ])
    .default("featured"),
  limit: z.coerce.number().int().min(1).max(60).default(24),
  page: z.coerce.number().int().min(1).default(1),
  minPriceCents: z.coerce.number().int().min(0).optional(),
  maxPriceCents: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: z.enum(["0", "1"]).optional(),
  onSale: z.enum(["0", "1"]).optional(),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(1, "Enter a discount code").max(40),
  subtotalCents: z.number().int().positive("Add something to your bag first"),
});
