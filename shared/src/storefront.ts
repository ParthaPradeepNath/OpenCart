import { z } from "zod";

export type StoreCategory = {
  id: string;
  name: string;
  slug: string;
  count: number;
};

export type StoreProduct = {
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
  category: { name: string; slug: string } | null;
};

export type StoreCatalog = {
  categories: StoreCategory[];
  products: StoreProduct[];
  total: number;
};

export type StoreProductDetail = StoreProduct & {
  related: StoreProduct[];
};

export const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, "Enter your name").max(120),
    email: z.string().trim().email("Enter a valid email"),
    phone: z.string().trim().max(30).optional(),
  }),
  address: z.object({
    line1: z.string().trim().min(4, "Enter the street address").max(160),
    line2: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2, "Enter the city").max(80),
    region: z.string().trim().min(2, "Enter the state").max(80),
    postalCode: z.string().trim().min(4, "Enter the PIN code").max(12),
    country: z.string().trim().min(2).max(80).default("India"),
  }),
  items: z
    .array(z.object({ productId: z.string().uuid(), qty: z.number().int().min(1).max(20) }))
    .min(1, "Your bag is empty")
    .max(40),
  discountCode: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export type CheckoutResult = {
  orderNo: string;
  totalCents: number;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  itemCount: number;
  discountCode: string | null;
};
