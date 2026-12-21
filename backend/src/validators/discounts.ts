import { z } from "zod";

export const discountInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters")
    .max(32)
    .regex(
      /^[A-Z0-9_-]+$/,
      "Uppercase letters, numbers, dashes and underscores"
    ),
  type: z.enum(["percent", "fixed", "free_shipping"]),
  value: z.number().int().min(0).max(100_000_000),
  minSpendCents: z.number().int().min(0).default(0),
  usageLimit: z.number().int().min(1).nullable().default(null),
  perCustomerLimit: z.number().int().min(1).max(100).default(1),
  firstOrderOnly: z.boolean().default(false),
  scope: z.enum(["all", "products", "categories"]).default("all"),
  startsAt: z.string(),
  endsAt: z.string().nullable().default(null),
  enabled: z.boolean().default(true),
});
