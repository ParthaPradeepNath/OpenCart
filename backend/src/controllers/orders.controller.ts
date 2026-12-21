import {
  canTransition,
  ORDER_STATUSES,
  orderListQuerySchema,
  type OrderStatus,
  pageOf,
} from "@opencart/shared";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import {
  customers,
  orderEvents,
  orderItems,
  orders,
  transactions,
} from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { refundSchema, statusUpdateSchema } from "../validators/orders";

export async function getOrders(request: FastifyRequest) {
  const query = orderListQuerySchema.parse(request.query);
  const filters: SQL[] = [];
  if (query.q) {
    const term = `%${query.q}%`;
    const match = or(
      ilike(orders.orderNo, term),
      ilike(customers.email, term),
      ilike(customers.name, term)
    );
    if (match) filters.push(match);
  }
  if (query.status) filters.push(eq(orders.status, query.status));
  if (query.paymentStatus)
    filters.push(sql`${orders.paymentStatus}::text = ${query.paymentStatus}`);
  if (query.channel) filters.push(eq(orders.channel, query.channel));
  if (query.from)
    filters.push(gte(orders.createdAt, new Date(`${query.from}T00:00:00Z`)));
  if (query.to)
    filters.push(lte(orders.createdAt, new Date(`${query.to}T23:59:59Z`)));

  const where = filters.length > 0 ? and(...filters) : undefined;

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderNo: orders.orderNo,
        createdAt: orders.createdAt,
        customerName: sql<string>`coalesce(${customers.name}, 'Guest')`,
        customerEmail: sql<string>`coalesce(${customers.email}, '')`,
        itemCount: sql<number>`count(${orderItems.id})::int`,
        totalCents: orders.totalCents,
        paymentStatus: orders.paymentStatus,
        status: orders.status,
        channel: orders.channel,
      })
      .from(orders)
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(where)
      .groupBy(orders.id, customers.name, customers.email)
      .orderBy(desc(orders.createdAt))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sql<number>`count(distinct ${orders.id})::int` })
      .from(orders)
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .where(where),
  ]);

  return pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize);
}

export async function getOrdersOpenCount(request: FastifyRequest) {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(sql`${orders.status}::text in ('pending_payment', 'paid')`);
  return { count: rows[0]?.count ?? 0 };
}

export async function getOrdersId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const { id } = request.params as { id: string };
  const rows = await db
    .select({ order: orders, customer: customers })
    .from(orders)
    .leftJoin(customers, eq(customers.id, orders.customerId))
    .where(eq(orders.id, id))
    .limit(1);

  const row = rows[0];
  if (!row)
    return reply.code(404).send({ error: { message: "Order not found" } });

  const [items, events, payments] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, id))
      .orderBy(desc(orderEvents.createdAt)),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.orderId, id))
      .orderBy(desc(transactions.createdAt)),
  ]);

  return {
    ...row.order,
    customer: row.customer,
    items,
    events,
    transactions: payments,
  };
}

export async function patchOrdersIdStatus(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin", "support"])) return;
  const { id } = request.params as { id: string };
  const input = statusUpdateSchema.safeParse(request.body);
  if (!input.success)
    return reply.code(422).send({
      error: { message: "Invalid status update", issues: input.error.issues },
    });

  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  const current = rows[0];
  if (!current)
    return reply.code(404).send({ error: { message: "Order not found" } });

  const next = input.data.status;
  if (next !== current.status && !canTransition(current.status, next)) {
    return reply.code(409).send({
      error: {
        message: `Can't move an order from ${current.status} to ${next}`,
      },
    });
  }

  const now = new Date();
  const [updated] = await db
    .update(orders)
    .set({
      status: next,
      carrier: input.data.carrier ?? current.carrier,
      trackingNo: input.data.trackingNo ?? current.trackingNo,
      shippedAt: next === "shipped" ? now : current.shippedAt,
      deliveredAt: next === "delivered" ? now : current.deliveredAt,
      updatedAt: now,
    })
    .where(eq(orders.id, id))
    .returning();

  await db.insert(orderEvents).values({
    orderId: id,
    type: `order.${next}`,
    message:
      input.data.note?.trim() || `Status changed to ${next.replace(/_/g, " ")}`,
    actorId: request.sessionUser?.id ?? null,
    payload: {
      from: current.status,
      to: next,
      carrier: input.data.carrier,
      trackingNo: input.data.trackingNo,
    },
  });

  await recordAudit(request, {
    action: "order.status",
    entity: "order",
    entityId: id,
    summary: `${current.orderNo}: ${current.status} → ${next}`,
    payload: { from: current.status, to: next },
  });

  return updated;
}

export async function patchOrdersIdRefund(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = refundSchema.safeParse(request.body);
  if (!input.success)
    return reply.code(422).send({
      error: { message: "Invalid refund", issues: input.error.issues },
    });

  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  const current = rows[0];
  if (!current)
    return reply.code(404).send({ error: { message: "Order not found" } });
  if (input.data.amountCents > current.totalCents) {
    return reply
      .code(422)
      .send({ error: { message: "Refund is larger than the order total" } });
  }

  const full = input.data.amountCents === current.totalCents;
  const [updated] = await db
    .update(orders)
    .set({
      status: full ? "refunded" : current.status,
      paymentStatus: full ? "refunded" : "partially_refunded",
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  await db.insert(orderEvents).values({
    orderId: id,
    type: "order.refunded",
    message: input.data.reason,
    actorId: request.sessionUser?.id ?? null,
    payload: { amountCents: input.data.amountCents, full },
  });

  await recordAudit(request, {
    action: "order.refund",
    entity: "order",
    entityId: id,
    summary: `Refunded ${(input.data.amountCents / 100).toFixed(2)} on ${current.orderNo}`,
    payload: {
      amountCents: input.data.amountCents,
      reason: input.data.reason,
      full,
    },
  });

  return updated;
}
