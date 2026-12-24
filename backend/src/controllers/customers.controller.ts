import { customerListQuerySchema, pageOf } from "@opencart/shared";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import { customers, orders } from "../db/schema";
import type { ShippingAddress } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { PUBLIC_EMAIL } from "../services/customers.service";
import { updateSchema } from "../validators/customers";

export async function getCustomers(request: Request, response: Response) {
  const query = customerListQuerySchema.parse(request.query);
  const filters = query;

  const where: SQL[] = [];
  if (filters.q) {
    const term = `%${filters.q}%`;
    const match = or(ilike(customers.name, term), ilike(customers.email, term));
    if (match) where.push(match);
  }
  if (filters.segment)
    where.push(sql`${customers.segment}::text = ${filters.segment}`);

  const clause = where.length > 0 ? and(...where) : undefined;

  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      segment: customers.segment,
      tags: customers.tags,
      emailOptIn: customers.emailOptIn,
      anonymisedAt: customers.anonymisedAt,
      createdAt: customers.createdAt,
      orderCount: sql<number>`count(${orders.id})::int`,
      spentCents: sql<number>`coalesce(sum(${orders.totalCents}) filter (where ${orders.status}::text in ('paid', 'shipped', 'delivered')), 0)::int`,
      lastOrderAt: sql<string | null>`max(${orders.createdAt})`,
    })
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .where(clause)
    .groupBy(customers.id)
    .orderBy(
      desc(
        sql`coalesce(sum(${orders.totalCents}) filter (where ${orders.status}::text in ('paid', 'shipped', 'delivered')), 0)`
      )
    )
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const totalRow = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customers)
    .where(clause);

  response.json(
    pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize)
  );
  return;
}

export async function getCustomersId(request: Request, response: Response) {
  const { id } = request.params as { id: string };
  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  const customer = rows[0];
  if (!customer) {
    response.status(404).json({ error: { message: "Customer not found" } });
    return;
  }

  const history = await db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      createdAt: orders.createdAt,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      totalCents: orders.totalCents,
      channel: orders.channel,
      shippingAddress: orders.shippingAddress,
    })
    .from(orders)
    .where(eq(orders.customerId, id))
    .orderBy(desc(orders.createdAt));

  const paid = history.filter((order) =>
    ["paid", "shipped", "delivered"].includes(order.status)
  );
  const spentCents = paid.reduce((sum, order) => sum + order.totalCents, 0);

  const addresses = new Map<string, ShippingAddress>();
  for (const order of history) {
    if (!order.shippingAddress) continue;
    const key = `${order.shippingAddress.line1}|${order.shippingAddress.postalCode}`;
    if (!addresses.has(key)) addresses.set(key, order.shippingAddress);
  }

  response.json({
    ...customer,
    orders: history,
    stats: {
      orderCount: history.length,
      paidOrderCount: paid.length,
      spentCents,
      averageOrderCents:
        paid.length === 0 ? 0 : Math.round(spentCents / paid.length),
      lastOrderAt: history[0]?.createdAt ?? null,
    },
    addresses: [...addresses.values()],
  });
  return;
}

export async function patchCustomersId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin", "support"])) return;
  const { id } = request.params as { id: string };
  const input = updateSchema.safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: {
        message: "Invalid customer update",
        issues: input.error.issues,
      },
    });
    return;
  }

  const [updated] = await db
    .update(customers)
    .set(input.data)
    .where(eq(customers.id, id))
    .returning();
  if (!updated) {
    response.status(404).json({ error: { message: "Customer not found" } });
    return;
  }
  await recordAudit(request, {
    action: "customer.update",
    entity: "customer",
    entityId: id,
    summary: `Updated ${updated.name}`,
    payload: input.data as Record<string, unknown>,
  });
  response.json(updated);
  return;
}

export async function postCustomersIdAnonymise(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner"])) return;
  const { id } = request.params as { id: string };
  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  const customer = rows[0];
  if (!customer) {
    response.status(404).json({ error: { message: "Customer not found" } });
    return;
  }
  if (customer.anonymisedAt) {
    response
      .status(409)
      .json({ error: { message: "This customer is already anonymised" } });
    return;
  }

  const [updated] = await db
    .update(customers)
    .set({
      name: "Anonymised customer",
      email: PUBLIC_EMAIL,
      phone: null,
      notes: null,
      tags: [],
      anonymisedAt: new Date(),
    })
    .where(eq(customers.id, id))
    .returning();

  await recordAudit(request, {
    action: "customer.anonymise",
    entity: "customer",
    entityId: id,
    summary: `Anonymised customer ${customer.email}`,
  });

  response.json(updated);
  return;
}
