import type {
  BestSeller,
  DashboardSummary,
  DateRange,
  Kpi,
  ProfitPoint,
  WeekdayActivity,
} from "@opencart/shared";
import { and, gte, lte, sql } from "drizzle-orm";

import { db } from "../db/client";
import { customers, dailyMetrics } from "../db/schema";
import { imageFields } from "./media.service";

export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return toDay(date);
}

export function daysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000) + 1;
}

export function deltaPct(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function resolveRange(
  preset = "30d",
  from?: string,
  to?: string
): DateRange {
  const today = toDay(new Date());
  let start: string;
  let end = today;
  let label: string;

  if (from && ISO_DAY.test(from)) {
    start = from;
    if (to && ISO_DAY.test(to)) end = to;
    label = `${start} – ${end}`;
  } else {
    const span =
      preset === "7d" ? 7 : preset === "90d" ? 90 : preset === "12m" ? 365 : 30;
    start = addDays(today, -(span - 1));
    label =
      preset === "7d"
        ? "Last 7 days"
        : preset === "90d"
          ? "Last 90 days"
          : preset === "12m"
            ? "Last 12 months"
            : "Last 30 days";
  }

  const days = daysBetween(start, end);
  const previousTo = addDays(start, -1);
  const previousFrom = addDays(previousTo, -(days - 1));
  return {
    from: start,
    to: end,
    days,
    label,
    previous: { from: previousFrom, to: previousTo },
  };
}

export type MetricRow = {
  day: string;
  pageViews: number;
  visitors: number;
  clicks: number;
  orderCount: number;
  revenueCents: number;
  profitCents: number;
};

export async function loadMetrics(
  from: string,
  to: string
): Promise<MetricRow[]> {
  return db
    .select({
      day: dailyMetrics.day,
      pageViews: dailyMetrics.pageViews,
      visitors: dailyMetrics.visitors,
      clicks: dailyMetrics.clicks,
      orderCount: dailyMetrics.orderCount,
      revenueCents: dailyMetrics.revenueCents,
      profitCents: dailyMetrics.profitCents,
    })
    .from(dailyMetrics)
    .where(and(gte(dailyMetrics.day, from), lte(dailyMetrics.day, to)))
    .orderBy(dailyMetrics.day);
}

export function sum(
  rows: MetricRow[],
  key: keyof Omit<MetricRow, "day">
): number {
  return rows.reduce((total, row) => total + row[key], 0);
}

export function numberedRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  const rows = (result as { rows?: unknown })?.rows;
  return Array.isArray(rows) ? (rows as T[]) : [];
}

export async function bestSellers(
  from: string,
  to: string
): Promise<BestSeller[]> {
  const result = await db.execute(sql`
    select p.id as "productId", p.sku, p.name, p.image_key as "imageKey", p.image_url as "imageUrl", p.rating,
           sum(oi.qty)::int as "unitsSold",
           sum(oi.qty * oi.unit_price_cents)::int as "revenueCents"
    from order_items oi
    join orders o on o.id = oi.order_id
    join products p on p.id = oi.product_id
    where o.status::text in ('paid', 'shipped', 'delivered')
      and o.created_at >= ${`${from}T00:00:00Z`}
      and o.created_at < ${`${addDays(to, 1)}T00:00:00Z`}
    group by p.id, p.sku, p.name, p.image_key, p.image_url, p.rating
    order by "unitsSold" desc
    limit 6
  `);
  const rows = numberedRows<BestSeller & { imageKey: string | null }>(result);
  return rows.map((row) => ({
    ...row,
    ...imageFields(row.imageKey, row.imageUrl),
  }));
}

export async function customerMix() {
  const rows = await db
    .select({ segment: customers.segment, count: sql<number>`count(*)::int` })
    .from(customers)
    .groupBy(customers.segment);
  const order = { retailer: 0, distributor: 1, wholesaler: 2 } as const;
  return rows.sort((a, b) => (order[a.segment] ?? 9) - (order[b.segment] ?? 9));
}

export async function repeatCustomerRate(from: string, to: string) {
  const result = await db.execute(sql`
    select
      count(*)::int as "total",
      count(*) filter (where order_count >= 2)::int as "repeat"
    from (
      select o.customer_id, count(*)::int as order_count
      from orders o
      where o.customer_id is not null
        and o.status::text in ('paid', 'shipped', 'delivered')
        and o.created_at >= ${`${from}T00:00:00Z`}
        and o.created_at < ${`${addDays(to, 1)}T00:00:00Z`}
      group by o.customer_id
    ) per_customer
  `);
  const row = numberedRows<{ total: number; repeat: number }>(result)[0];
  const total = row?.total ?? 0;
  const repeat = row?.repeat ?? 0;
  return {
    total,
    repeat,
    ratePct: total === 0 ? 0 : Math.round((repeat / total) * 100),
  };
}

export const KPI_META: {
  key: Kpi["key"];
  label: string;
  field: keyof Omit<MetricRow, "day">;
}[] = [
  { key: "page_views", label: "Page Views", field: "pageViews" },
  { key: "visitors", label: "Visitors", field: "visitors" },
  { key: "clicks", label: "Clicks", field: "clicks" },
  { key: "orders", label: "Orders", field: "orderCount" },
];

export async function buildDashboardSummary(
  range: DateRange
): Promise<DashboardSummary> {
  const [current, previous] = await Promise.all([
    loadMetrics(range.from, range.to),
    loadMetrics(range.previous.from, range.previous.to),
  ]);

  const kpis: Kpi[] = KPI_META.map((meta) => {
    const value = sum(current, meta.field);
    const previousValue = sum(previous, meta.field);
    return {
      key: meta.key,
      label: meta.label,
      value,
      previousValue,
      deltaPct: deltaPct(value, previousValue),
    };
  });

  const currentProfit = sum(current, "profitCents");
  const previousProfit = sum(previous, "profitCents");

  const points: ProfitPoint[] = current.map((row, index) => {
    const previousRow = previous[index];
    const date = new Date(`${row.day}T00:00:00Z`);
    return {
      date: row.day,
      valueCents: row.profitCents,
      previousValueCents: previousRow?.profitCents ?? 0,
      month: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
    };
  });

  const [sellers, mix, repeat] = await Promise.all([
    bestSellers(range.from, range.to),
    customerMix(),
    repeatCustomerRate(range.from, range.to),
  ]);

  const weekdayTotals = new Array(7).fill(0) as number[];
  for (const row of current) {
    const weekday = new Date(`${row.day}T00:00:00Z`).getUTCDay();
    weekdayTotals[weekday] = (weekdayTotals[weekday] ?? 0) + row.visitors;
  }
  const weekdayActivity: WeekdayActivity[] = weekdayTotals.map(
    (visitors, weekday) => ({ weekday, visitors })
  );
  const peakWeekday = weekdayActivity.reduce(
    (best, day) => (day.visitors > best.visitors ? day : best),
    weekdayActivity[0] ?? { weekday: 0, visitors: 0 }
  ).weekday;

  return {
    range,
    kpis,
    profit: {
      totalCents: currentProfit,
      previousTotalCents: previousProfit,
      deltaPct: deltaPct(currentProfit, previousProfit),
      points,
      comparisonLabel: "vs. previous period",
    },
    customers: mix,
    bestSellers: sellers,
    weekdayActivity,
    peakWeekday,
    repeatCustomerRate: { ratePct: repeat.ratePct, targetPct: 80 },
  };
}
