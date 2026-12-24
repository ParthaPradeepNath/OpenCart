import type { CustomerSegment } from "./domain";

export type DateRange = {
  from: string;
  to: string;
  days: number;
  label: string;
  previous: { from: string; to: string };
};

export type KpiKey = "page_views" | "visitors" | "clicks" | "orders";

export type Kpi = {
  key: KpiKey;
  label: string;
  value: number;
  previousValue: number;
  deltaPct: number;
};

export type ProfitPoint = {
  date: string;
  valueCents: number;
  previousValueCents: number;
  month: string;
};

export type ProfitSummary = {
  totalCents: number;
  previousTotalCents: number;
  deltaPct: number;
  points: ProfitPoint[];
  comparisonLabel: string;
};

export type CustomerMix = {
  segment: CustomerSegment;
  count: number;
};

export type BestSeller = {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string | null;
  imageSrcSet: string | null;
  unitsSold: number;
  revenueCents: number;
  rating: number;
};

export type WeekdayActivity = {
  weekday: number;
  visitors: number;
};

export type DashboardSummary = {
  range: DateRange;
  kpis: Kpi[];
  profit: ProfitSummary;
  customers: CustomerMix[];
  bestSellers: BestSeller[];
  weekdayActivity: WeekdayActivity[];
  peakWeekday: number;
  repeatCustomerRate: { ratePct: number; targetPct: number };
};

export type OrderListItem = {
  id: string;
  orderNo: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  itemCount: number;
  totalCents: number;
  paymentStatus: string;
  status: string;
  channel: string;
};

export type ProductListItem = {
  id: string;
  name: string;
  sku: string;
  imageKey: string | null;
  imageUrl: string | null;
  imageSrcSet: string | null;
  priceCents: number;
  stock: number;
  status: string;
  categoryName: string | null;
  unitsSold: number;
  revenueCents: number;
  rating: number;
};

export type OpenOrderCount = { count: number };
