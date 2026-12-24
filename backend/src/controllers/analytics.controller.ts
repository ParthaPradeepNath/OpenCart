import { dateRangeQuerySchema } from "@opencart/shared";
import { and, gte, lte, sql } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import { dailyMetrics } from "../db/schema";
import { resolveWindow } from "../services/finances.service";
import { rows } from "../utils/sql";

export async function getAnalyticsTraffic(
  request: Request,
  response: Response
) {
  const { preset, from, to } = dateRangeQuerySchema.parse(request.query);
  const window = resolveWindow(preset, from, to);

  const [current, previous] = await Promise.all([
    db
      .select({
        day: dailyMetrics.day,
        pageViews: dailyMetrics.pageViews,
        visitors: dailyMetrics.visitors,
        clicks: dailyMetrics.clicks,
        orders: dailyMetrics.orderCount,
      })
      .from(dailyMetrics)
      .where(
        and(
          gte(dailyMetrics.day, window.from),
          lte(dailyMetrics.day, window.to)
        )
      )
      .orderBy(dailyMetrics.day),
    db
      .select({
        pageViews: sql<number>`coalesce(sum(${dailyMetrics.pageViews}), 0)::int`,
        visitors: sql<number>`coalesce(sum(${dailyMetrics.visitors}), 0)::int`,
        clicks: sql<number>`coalesce(sum(${dailyMetrics.clicks}), 0)::int`,
        orders: sql<number>`coalesce(sum(${dailyMetrics.orderCount}), 0)::int`,
      })
      .from(dailyMetrics)
      .where(
        and(
          gte(dailyMetrics.day, window.previous.from),
          lte(dailyMetrics.day, window.previous.to)
        )
      ),
  ]);

  const totals = current.reduce(
    (acc, row) => ({
      pageViews: acc.pageViews + row.pageViews,
      visitors: acc.visitors + row.visitors,
      clicks: acc.clicks + row.clicks,
      orders: acc.orders + row.orders,
    }),
    { pageViews: 0, visitors: 0, clicks: 0, orders: 0 }
  );

  const channels = rows<{ name: string; revenue: number; orders: number }>(
    await db.execute(sql`
          select channel as name, sum(total_cents)::int as revenue, count(*)::int as orders
          from orders
          where status::text in ('paid', 'shipped', 'delivered')
            and created_at >= ${`${window.from}T00:00:00Z`}
            and created_at < ${`${window.to}T23:59:59Z`}
          group by 1 order by revenue desc
        `)
  );

  response.json({
    window,
    series: current,
    totals,
    previous: previous[0] ?? {
      pageViews: 0,
      visitors: 0,
      clicks: 0,
      orders: 0,
    },
    channels,
  });
  return;
}

export async function getAnalyticsFunnel(request: Request, response: Response) {
  const { preset, from, to } = dateRangeQuerySchema.parse(request.query);
  const window = resolveWindow(preset, from, to);

  const metricRow = await db
    .select({
      visitors: sql<number>`coalesce(sum(${dailyMetrics.visitors}), 0)::int`,
      clicks: sql<number>`coalesce(sum(${dailyMetrics.clicks}), 0)::int`,
    })
    .from(dailyMetrics)
    .where(
      and(gte(dailyMetrics.day, window.from), lte(dailyMetrics.day, window.to))
    );

  const orderRow = rows<{ created: number; paid: number; fulfilled: number }>(
    await db.execute(sql`
          select count(*)::int as created,
                 count(*) filter (where status::text in ('paid', 'shipped', 'delivered'))::int as paid,
                 count(*) filter (where status::text in ('shipped', 'delivered'))::int as fulfilled
          from orders
          where created_at >= ${`${window.from}T00:00:00Z`}
            and created_at < ${`${window.to}T23:59:59Z`}
        `)
  )[0] ?? { created: 0, paid: 0, fulfilled: 0 };

  const visitors = metricRow[0]?.visitors ?? 0;
  const clicks = metricRow[0]?.clicks ?? 0;

  response.json({
    window,
    stages: [
      { key: "visits", label: "Visits", count: visitors, source: "analytics" },
      {
        key: "engaged",
        label: "Product interest",
        count: clicks,
        source: "analytics",
      },
      {
        key: "checkout",
        label: "Checkout started",
        count: orderRow.created,
        source: "orders",
      },
      { key: "paid", label: "Paid", count: orderRow.paid, source: "orders" },
      {
        key: "fulfilled",
        label: "Fulfilled",
        count: orderRow.fulfilled,
        source: "orders",
      },
    ],
  });
  return;
}

export async function getAnalyticsCohorts(
  _request: Request,
  response: Response
) {
  const cohorts = rows<{
    cohort: string;
    customers: number;
    repeat_customers: number;
    revenue: number;
    orders: number;
  }>(
    await db.execute(sql`
          with first_orders as (
            select customer_id, min(date_trunc('month', created_at)) as cohort_month
            from orders
            where customer_id is not null and status::text in ('paid', 'shipped', 'delivered')
            group by customer_id
          )
          select to_char(f.cohort_month, 'YYYY-MM') as cohort,
                 count(distinct f.customer_id)::int as customers,
                 count(distinct case when stats.order_count >= 2 then f.customer_id end)::int as repeat_customers,
                 sum(stats.spent)::int as revenue,
                 sum(stats.order_count)::int as orders
          from first_orders f
          join (
            select customer_id, count(*)::int as order_count, sum(total_cents)::int as spent
            from orders
            where status::text in ('paid', 'shipped', 'delivered')
            group by customer_id
          ) stats on stats.customer_id = f.customer_id
          group by 1
          order by 1 desc
          limit 12
        `)
  );

  response.json({
    items: cohorts.map((row) => ({
      cohort: row.cohort,
      customers: row.customers,
      repeatCustomers: row.repeat_customers,
      repeatRatePct:
        row.customers === 0
          ? 0
          : Math.round((row.repeat_customers / row.customers) * 100),
      revenueCents: row.revenue,
      orders: row.orders,
    })),
  });
  return;
}

export async function getAnalyticsTopProducts(
  request: Request,
  response: Response
) {
  const { preset, from, to } = dateRangeQuerySchema.parse(request.query);
  const window = resolveWindow(preset, from, to);

  response.json({
    items: rows<{
      id: string;
      name: string;
      sku: string;
      units: number;
      revenue: number;
    }>(
      await db.execute(sql`
            select p.id, p.name, p.sku, sum(oi.qty)::int as units, sum(oi.qty * oi.unit_price_cents)::int as revenue
            from order_items oi
            join orders o on o.id = oi.order_id
            join products p on p.id = oi.product_id
            where o.status::text in ('paid', 'shipped', 'delivered')
              and o.created_at >= ${`${window.from}T00:00:00Z`}
              and o.created_at < ${`${window.to}T23:59:59Z`}
            group by p.id, p.name, p.sku
            order by revenue desc
            limit 8
          `)
    ),
  });
  return;
}
