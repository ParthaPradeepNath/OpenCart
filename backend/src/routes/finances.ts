import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { pageOf, paginationSchema } from "@opencart/shared";
import { db } from "../db/client";
import { customers, invoices, orderItems, orders, products, categories, transactions } from "../db/schema";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function resolveWindow(preset = "30d", from?: string, to?: string) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const end = to && ISO_DAY.test(to) ? to : today.toISOString().slice(0, 10);
  let start: string;
  if (from && ISO_DAY.test(from)) {
    start = from;
  } else {
    const span = preset === "7d" ? 7 : preset === "90d" ? 90 : preset === "12m" ? 365 : 30;
    const date = new Date(`${end}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (span - 1));
    start = date.toISOString().slice(0, 10);
  }
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  const prevEnd = new Date(Date.parse(`${start}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const prevStart = new Date(Date.parse(`${prevEnd}T00:00:00Z`) - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  return { from: start, to: end, days, previous: { from: prevStart, to: prevEnd } };
}

const paidStatus = sql`${orders.status}::text in ('paid', 'shipped', 'delivered')`;

export async function financeRoutes(app: FastifyInstance) {
  app.get("/invoices", async (request) => {
    const query = paginationSchema.parse(request.query);
    const { q, status } = request.query as { q?: string; status?: string };

    const filters: SQL[] = [];
    if (q) {
      const term = `%${q}%`;
      const match = or(ilike(invoices.invoiceNo, term), ilike(orders.orderNo, term));
      if (match) filters.push(match);
    }
    if (status && status !== "all") filters.push(eq(invoices.status, status));
    const clause = filters.length > 0 ? and(...filters) : undefined;

    const [rows, totalRow] = await Promise.all([
      db
        .select({
          id: invoices.id,
          invoiceNo: invoices.invoiceNo,
          status: invoices.status,
          totalCents: invoices.totalCents,
          issuedAt: invoices.issuedAt,
          dueAt: invoices.dueAt,
          paidAt: invoices.paidAt,
          orderId: orders.id,
          orderNo: orders.orderNo,
          customerName: sql<string>`coalesce(${customers.name}, 'Guest')`,
          customerEmail: sql<string>`coalesce(${customers.email}, '')`,
        })
        .from(invoices)
        .leftJoin(orders, eq(orders.id, invoices.orderId))
        .leftJoin(customers, eq(customers.id, orders.customerId))
        .where(clause)
        .orderBy(desc(invoices.issuedAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ count: sql<number>`count(*)::int` }).from(invoices).leftJoin(orders, eq(orders.id, invoices.orderId)).where(clause),
    ]);

    return pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize);
  });

  app.get("/invoices/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const rows = await db
      .select({ invoice: invoices, order: orders, customer: customers })
      .from(invoices)
      .leftJoin(orders, eq(orders.id, invoices.orderId))
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .where(eq(invoices.id, id))
      .limit(1);

    const row = rows[0];
    if (!row) return reply.code(404).send({ error: { message: "Invoice not found" } });

    const items = row.order ? await db.select().from(orderItems).where(eq(orderItems.orderId, row.order.id)) : [];
    return { ...row.invoice, order: row.order, customer: row.customer, items };
  });

  app.get("/transactions", async (request) => {
    const query = paginationSchema.parse(request.query);
    const { q, from, to } = request.query as { q?: string; from?: string; to?: string };

    const filters: SQL[] = [];
    if (q) {
      const term = `%${q}%`;
      const match = or(ilike(transactions.providerRef, term), ilike(orders.orderNo, term));
      if (match) filters.push(match);
    }
    if (from && ISO_DAY.test(from)) filters.push(gte(transactions.createdAt, new Date(`${from}T00:00:00Z`)));
    if (to && ISO_DAY.test(to)) filters.push(lte(transactions.createdAt, new Date(`${to}T23:59:59Z`)));
    const clause = filters.length > 0 ? and(...filters) : undefined;

    const [rows, totalRow, sums] = await Promise.all([
      db
        .select({
          id: transactions.id,
          provider: transactions.provider,
          providerRef: transactions.providerRef,
          amountCents: transactions.amountCents,
          feeCents: transactions.feeCents,
          netCents: transactions.netCents,
          status: transactions.status,
          createdAt: transactions.createdAt,
          orderId: orders.id,
          orderNo: orders.orderNo,
        })
        .from(transactions)
        .leftJoin(orders, eq(orders.id, transactions.orderId))
        .where(clause)
        .orderBy(desc(transactions.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ count: sql<number>`count(*)::int` }).from(transactions).leftJoin(orders, eq(orders.id, transactions.orderId)).where(clause),
      db
        .select({
          gross: sql<number>`coalesce(sum(${transactions.amountCents}), 0)::int`,
          fees: sql<number>`coalesce(sum(${transactions.feeCents}), 0)::int`,
          net: sql<number>`coalesce(sum(${transactions.netCents}), 0)::int`,
        })
        .from(transactions)
        .leftJoin(orders, eq(orders.id, transactions.orderId))
        .where(clause),
    ]);

    return { ...pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize), totals: sums[0] };
  });

  app.get("/reports/sales", async (request) => {
    const { preset, from, to } = request.query as { preset?: string; from?: string; to?: string };
    const window = resolveWindow(preset, from, to);

    const series = await db.execute(sql`
      select to_char(date_trunc('day', o.created_at), 'YYYY-MM-DD') as day,
             sum(o.total_cents)::int as revenue,
             sum(o.total_cents - coalesce(item_cost.cost, 0))::int as profit,
             count(*)::int as orders
      from orders o
      left join (
        select oi.order_id, sum(oi.qty * oi.unit_cost_cents)::int as cost
        from order_items oi group by oi.order_id
      ) item_cost on item_cost.order_id = o.id
      where o.status::text in ('paid', 'shipped', 'delivered')
        and o.created_at >= ${`${window.from}T00:00:00Z`}
        and o.created_at < ${`${window.to}T23:59:59Z`}
      group by 1 order by 1
    `);

    const byCategory = await db.execute(sql`
      select coalesce(c.name, 'Uncategorised') as name,
             sum(oi.qty * oi.unit_price_cents)::int as revenue,
             sum(oi.qty)::int as units
      from order_items oi
      join orders o on o.id = oi.order_id
      left join products p on p.id = oi.product_id
      left join categories c on c.id = p.category_id
      where o.status::text in ('paid', 'shipped', 'delivered')
        and o.created_at >= ${`${window.from}T00:00:00Z`}
        and o.created_at < ${`${window.to}T23:59:59Z`}
      group by 1 order by revenue desc
    `);

    const byChannel = await db.execute(sql`
      select o.channel as name, sum(o.total_cents)::int as revenue, count(*)::int as orders
      from orders o
      where o.status::text in ('paid', 'shipped', 'delivered')
        and o.created_at >= ${`${window.from}T00:00:00Z`}
        and o.created_at < ${`${window.to}T23:59:59Z`}
      group by 1 order by revenue desc
    `);

    const byProduct = await db.execute(sql`
      select p.id, p.name, p.sku,
             sum(oi.qty)::int as units,
             sum(oi.qty * oi.unit_price_cents)::int as revenue
      from order_items oi
      join orders o on o.id = oi.order_id
      join products p on p.id = oi.product_id
      where o.status::text in ('paid', 'shipped', 'delivered')
        and o.created_at >= ${`${window.from}T00:00:00Z`}
        and o.created_at < ${`${window.to}T23:59:59Z`}
      group by p.id, p.name, p.sku
      order by revenue desc
      limit 10
    `);

    const totals = await db.execute(sql`
      select coalesce(sum(o.total_cents), 0)::int as revenue,
             coalesce(sum(o.tax_cents), 0)::int as tax,
             coalesce(sum(o.shipping_cents), 0)::int as shipping,
             count(*)::int as orders
      from orders o
      where o.status::text in ('paid', 'shipped', 'delivered')
        and o.created_at >= ${`${window.from}T00:00:00Z`}
        and o.created_at < ${`${window.to}T23:59:59Z`}
    `);

    const refunds = await db.execute(sql`
      select count(*)::int as count, coalesce(sum(o.total_cents), 0)::int as amount
      from orders o
      where o.status::text = 'refunded'
        and o.created_at >= ${`${window.from}T00:00:00Z`}
        and o.created_at < ${`${window.to}T23:59:59Z`}
    `);

    const rowsOf = (result: unknown) => (Array.isArray(result) ? result : ((result as { rows?: unknown[] }).rows ?? []));

    return {
      window,
      series: rowsOf(series),
      byCategory: rowsOf(byCategory),
      byChannel: rowsOf(byChannel),
      byProduct: rowsOf(byProduct),
      totals: rowsOf(totals)[0] ?? { revenue: 0, tax: 0, shipping: 0, orders: 0 },
      refunds: rowsOf(refunds)[0] ?? { count: 0, amount: 0 },
    };
  });

  app.get("/finances/summary", async () => {
    const [invoiceTotals] = await db
      .select({
        open: sql<number>`count(*) filter (where ${invoices.status} = 'open')::int`,
        paid: sql<number>`count(*) filter (where ${invoices.status} = 'paid')::int`,
        outstanding: sql<number>`coalesce(sum(${invoices.totalCents}) filter (where ${invoices.status} = 'open'), 0)::int`,
      })
      .from(invoices);

    const [paymentTotals] = await db
      .select({
        gross: sql<number>`coalesce(sum(${transactions.amountCents}), 0)::int`,
        fees: sql<number>`coalesce(sum(${transactions.feeCents}), 0)::int`,
        net: sql<number>`coalesce(sum(${transactions.netCents}), 0)::int`,
        count: sql<number>`count(*)::int`,
      })
      .from(transactions);

    return { invoices: invoiceTotals, payments: paymentTotals };
  });

  app.get("/finances/tax", async () => {
    const rows = await db
      .select({
        month: sql<string>`to_char(date_trunc('month', ${orders.createdAt}), 'YYYY-MM')`,
        taxable: sql<number>`sum(${orders.subtotalCents})::int`,
        tax: sql<number>`sum(${orders.taxCents})::int`,
      })
      .from(orders)
      .where(paidStatus)
      .groupBy(sql`1`)
      .orderBy(asc(sql`1`));
    return { items: rows };
  });
}

export { resolveWindow, paidStatus };
