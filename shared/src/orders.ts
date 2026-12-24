import type { CustomerSegment, OrderStatus, PaymentStatus } from "./domain";
import type { PaymentMethod } from "./storefront";

export type OrderAddress = {
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
};

export type OrderLine = {
  id: string;
  productId: string | null;
  name: string;
  sku: string;
  qty: number;
  unitPriceCents: number;
};

export type OrderEventItem = {
  id: string;
  type: string;
  message: string;
  actorId: string | null;
  createdAt: string;
};

export type OrderTransaction = {
  id: string;
  provider: string;
  providerRef: string;
  amountCents: number;
  feeCents: number;
  netCents: number;
  status: string;
  createdAt: string;
};

export type OrderDetail = {
  id: string;
  orderNo: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  channel: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingAddress: OrderAddress | null;
  carrier: string | null;
  trackingNo: string | null;
  notes: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  paymentMethod: PaymentMethod | null;
  invoice: {
    id: string;
    invoiceNo: string;
    status: string;
    totalCents: number;
    paidAt: string | null;
  } | null;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    segment: CustomerSegment;
    createdAt: string;
  } | null;
  items: OrderLine[];
  events: OrderEventItem[];
  transactions: OrderTransaction[];
};
