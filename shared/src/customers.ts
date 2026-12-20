import type { CustomerSegment, OrderStatus, PaymentStatus } from "./domain";
import type { OrderAddress } from "./orders";

export type CustomerListItem = {
  id: string;
  name: string;
  email: string;
  segment: CustomerSegment;
  tags: string[];
  emailOptIn: boolean;
  anonymisedAt: string | null;
  createdAt: string;
  orderCount: number;
  spentCents: number;
  lastOrderAt: string | null;
};

export type CustomerOrder = {
  id: string;
  orderNo: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalCents: number;
  channel: string;
  shippingAddress: OrderAddress | null;
};

export type CustomerDetail = CustomerListItem & {
  phone: string | null;
  notes: string | null;
  orders: CustomerOrder[];
  stats: {
    orderCount: number;
    paidOrderCount: number;
    spentCents: number;
    averageOrderCents: number;
    lastOrderAt: string | null;
  };
  addresses: OrderAddress[];
};

export const DISCOUNT_TYPES = ["percent", "fixed", "free_shipping"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const DISCOUNT_SCOPES = ["all", "products", "categories"] as const;
export type DiscountScope = (typeof DISCOUNT_SCOPES)[number];

export type DiscountStatus = "active" | "scheduled" | "expired" | "disabled";

export type Discount = {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  minSpendCents: number;
  usageLimit: number | null;
  usedCount: number;
  perCustomerLimit: number;
  firstOrderOnly: boolean;
  scope: DiscountScope;
  startsAt: string;
  endsAt: string | null;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  status: DiscountStatus;
};

export type DiscountSummary = {
  total: number;
  active: number;
  scheduled: number;
  redemptions: number;
};
