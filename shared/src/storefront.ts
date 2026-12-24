import { z } from "zod";

export type StoreCategory = {
  id: string;
  name: string;
  slug: string;
  count: number;
  imageUrl: string | null;
  imageSrcSet: string | null;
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
  imageKey: string | null;
  imageUrl: string | null;
  imageSrcSet: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  category: { name: string; slug: string } | null;
};

export type CatalogFacets = {
  priceMinCents: number;
  priceMaxCents: number;
  onSaleCount: number;
  inStockCount: number;
  topRatedCount: number;
};

export type StoreCatalog = {
  categories: StoreCategory[];
  products: StoreProduct[];
  total: number;
  page: number;
  perPage: number;
  hasMore: boolean;
  facets: CatalogFacets;
};

export type StoreProductDetail = StoreProduct & {
  related: StoreProduct[];
};

export const PAYMENT_METHODS = ["upi", "card", "cod"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  upi: "UPI",
  card: "Card",
  cod: "Cash on delivery",
};

export const SHIPPING_METHODS = ["standard", "express"] as const;
export type ShippingMethod = (typeof SHIPPING_METHODS)[number];

export const SHIPPING_METHOD_LABEL: Record<ShippingMethod, string> = {
  standard: "Standard delivery",
  express: "Express delivery",
};

export const EXPRESS_SHIPPING_CENTS = 14_900;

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
    .array(
      z.object({
        productId: z.string().uuid(),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Your bag is empty")
    .max(40),
  shippingMethod: z.enum(SHIPPING_METHODS).default("standard"),
  paymentMethod: z.enum(PAYMENT_METHODS).default("upi"),
  discountCode: z.string().trim().max(40).optional(),
  giftNote: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(80).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export type CheckoutResult = {
  orderNo: string;
  token: string;
  status: string;
  paymentMethod: PaymentMethod;
  shippingMethod: ShippingMethod;
  totalCents: number;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  discountCents: number;
  itemCount: number;
  discountCode: string | null;
};

export type CouponCheck = {
  code: string;
  valid: boolean;
  message: string;
  discountCents: number;
  freeShipping: boolean;
};

export type StoreOrderLine = {
  productId: string | null;
  slug: string | null;
  name: string;
  sku: string;
  qty: number;
  unitPriceCents: number;
  stock: number;
  imageUrl: string | null;
  imageSrcSet: string | null;
};

export type StoreOrderEvent = {
  type: string;
  message: string;
  createdAt: string;
};

export type StoreOrderView = {
  orderNo: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: PaymentMethod | null;
  shippingMethod: ShippingMethod;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  discountCents: number;
  totalCents: number;
  customerName: string | null;
  customerEmail: string | null;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  } | null;
  carrier: string | null;
  trackingNo: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: StoreOrderLine[];
  invoiceNo: string | null;
  invoiceIssuedAt: string | null;
  events: StoreOrderEvent[];
};

export type StorePage = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  updatedAt: string;
};

export type StorePageSummary = {
  title: string;
  slug: string;
};
