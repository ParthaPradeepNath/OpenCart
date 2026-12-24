import {
  canTransition,
  formatCents,
  orderListQuerySchema,
  pageOf,
} from "@opencart/shared";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import {
  customers,
  invoices,
  orderEvents,
  orderItems,
  orders,
  products,
  transactions,
} from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import {
  orderCancelledMail,
  orderDeliveredMail,
  orderShippedMail,
  paymentReceiptMail,
  refundMail,
} from "../services/email-templates";
import { sendMail } from "../services/mail.service";
import {
  recordCashCollection,
  recordRefundTransaction,
  voidOpenInvoice,
} from "../services/payments.service";
import { orderView } from "../services/store.service";
import { refundSchema, statusUpdateSchema } from "../validators/orders";

export async function getOrders(request: Request, response: Response) {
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

  response.json(
    pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize)
  );
  return;
}

export async function getOrdersOpenCount(
  _request: Request,
  response: Response
) {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(sql`${orders.status}::text in ('pending_payment', 'paid')`);
  response.json({ count: rows[0]?.count ?? 0 });
  return;
}

export async function getOrdersId(request: Request, response: Response) {
  const { id } = request.params as { id: string };
  const rows = await db
    .select({ order: orders, customer: customers })
    .from(orders)
    .leftJoin(customers, eq(customers.id, orders.customerId))
    .where(eq(orders.id, id))
    .limit(1);

  const row = rows[0];
  if (!row) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }

  const [items, events, payments, invoiceRows] = await Promise.all([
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
    db
      .select({
        id: invoices.id,
        invoiceNo: invoices.invoiceNo,
        status: invoices.status,
        totalCents: invoices.totalCents,
        paidAt: invoices.paidAt,
      })
      .from(invoices)
      .where(eq(invoices.orderId, id))
      .limit(1),
  ]);

  const methodEvent = events.find(
    (event) =>
      event.type === "payment" &&
      typeof (event.payload as { method?: unknown } | null)?.method === "string"
  );
  const paymentMethod =
    (methodEvent?.payload as { method?: string } | null)?.method ?? null;

  response.json({
    ...row.order,
    customer: row.customer,
    paymentMethod,
    invoice: invoiceRows[0] ?? null,
    items,
    events,
    transactions: payments,
  });
  return;
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function restockOrderItems(tx: Transaction, orderId: string) {
  const items = await tx
    .select({ productId: orderItems.productId, qty: orderItems.qty })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  for (const item of items) {
    if (!item.productId) continue;
    await tx
      .update(products)
      .set({
        stock: sql`${products.stock} + ${item.qty}`,
        updatedAt: new Date(),
      })
      .where(eq(products.id, item.productId));
  }
}

export async function patchOrdersIdStatus(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner", "admin", "support"])) return;
  const { id } = request.params as { id: string };
  const input = statusUpdateSchema.safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Invalid status update", issues: input.error.issues },
    });
    return;
  }

  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  const current = rows[0];
  if (!current) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }

  const next = input.data.status;
  if (next !== current.status && !canTransition(current.status, next)) {
    response.status(409).json({
      error: {
        message: `Can't move an order from ${current.status} to ${next}`,
      },
    });
    return;
  }

  const now = new Date();
  const statusChanged = next !== current.status;
  const restock =
    statusChanged && next === "cancelled" && current.channel === "online_store";

  const [updated] = await db.transaction(async (tx) => {
    const row = await tx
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

    if (restock) await restockOrderItems(tx, id);
    if (statusChanged && next === "cancelled") await voidOpenInvoice(tx, id);

    if (statusChanged) {
      await tx.insert(orderEvents).values({
        orderId: id,
        type: `order.${next}`,
        message:
          input.data.note?.trim() ||
          `Status changed to ${next.replace(/_/g, " ")}`,
        actorId: request.sessionUser?.id ?? null,
        payload: {
          from: current.status,
          to: next,
          carrier: input.data.carrier,
          trackingNo: input.data.trackingNo,
        },
      });
    }

    return row;
  });

  await recordAudit(request, {
    action: "order.status",
    entity: "order",
    entityId: id,
    summary: `${current.orderNo}: ${current.status} → ${next}`,
    payload: { from: current.status, to: next },
  });

  if (
    next !== current.status &&
    ["shipped", "delivered", "cancelled"].includes(next)
  ) {
    const view = await orderView(current.orderNo);
    if (view?.customerEmail) {
      const content =
        next === "shipped"
          ? orderShippedMail(view)
          : next === "delivered"
            ? orderDeliveredMail(view)
            : orderCancelledMail(view);
      void sendMail({ to: view.customerEmail, ...content });
    }
  }

  response.json(updated);
  return;
}

export async function patchOrdersIdRefund(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = refundSchema.safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Invalid refund", issues: input.error.issues },
    });
    return;
  }

  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  const current = rows[0];
  if (!current) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }
  if (current.paymentStatus === "refunded") {
    response
      .status(409)
      .json({ error: { message: "This order is already refunded" } });
    return;
  }

  const refundedRows = await db
    .select({
      amount: sql<number>`coalesce(sum((${orderEvents.payload} ->> 'amountCents')::int), 0)`,
    })
    .from(orderEvents)
    .where(
      and(eq(orderEvents.orderId, id), eq(orderEvents.type, "order.refunded"))
    );
  const alreadyRefunded = Number(refundedRows[0]?.amount ?? 0);
  if (alreadyRefunded + input.data.amountCents > current.totalCents) {
    response.status(422).json({
      error: {
        message: `You can refund up to ${((current.totalCents - alreadyRefunded) / 100).toFixed(2)} more on this order`,
      },
    });
    return;
  }

  const full = alreadyRefunded + input.data.amountCents >= current.totalCents;
  const [updated] = await db.transaction(async (tx) => {
    const row = await tx
      .update(orders)
      .set({
        status: full ? "refunded" : current.status,
        paymentStatus: full ? "refunded" : "partially_refunded",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    if (full && current.channel === "online_store")
      await restockOrderItems(tx, id);

    const refund = await recordRefundTransaction(tx, {
      orderId: id,
      orderNo: current.orderNo,
      amountCents: input.data.amountCents,
      full,
    });

    await tx.insert(orderEvents).values({
      orderId: id,
      type: "order.refunded",
      message: input.data.reason,
      actorId: request.sessionUser?.id ?? null,
      payload: {
        amountCents: input.data.amountCents,
        full,
        transactionId: refund.id,
      },
    });

    return row;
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

  const refundedView = await orderView(current.orderNo);
  if (refundedView?.customerEmail)
    void sendMail({
      to: refundedView.customerEmail,
      ...refundMail(refundedView, input.data.amountCents, full),
    });

  response.json(updated);
  return;
}

export async function postOrdersIdCollectCash(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner", "admin", "support"])) return;
  const { id } = request.params as { id: string };

  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  const current = rows[0];
  if (!current) {
    response.status(404).json({ error: { message: "Order not found" } });
    return;
  }
  if (
    current.status === "cancelled" ||
    current.status === "refunded" ||
    current.status === "pending_payment" ||
    current.paymentStatus === "refunded"
  ) {
    response.status(409).json({
      error: { message: "This order isn’t waiting for cash on delivery" },
    });
    return;
  }

  const methodEvents = await db
    .select({ id: orderEvents.id })
    .from(orderEvents)
    .where(
      and(
        eq(orderEvents.orderId, id),
        eq(orderEvents.type, "payment"),
        sql`${orderEvents.payload} ->> 'method' = 'cod'`
      )
    )
    .limit(1);
  if (methodEvents.length === 0) {
    response.status(409).json({
      error: { message: "This order wasn’t placed with cash on delivery" },
    });
    return;
  }
  if (current.paymentStatus === "paid") {
    response
      .status(409)
      .json({
        error: { message: "Cash was already collected for this order" },
      });
    return;
  }

  const now = new Date();
  const [updated] = await db.transaction(async (tx) => {
    const row = await tx
      .update(orders)
      .set({ paymentStatus: "paid", paidAt: now, updatedAt: now })
      .where(eq(orders.id, id))
      .returning();

    const payment = await recordCashCollection(tx, {
      orderId: id,
      orderNo: current.orderNo,
      totalCents: current.totalCents,
    });

    const invoiceRows = await tx
      .select({ invoiceNo: invoices.invoiceNo })
      .from(invoices)
      .where(eq(invoices.orderId, id))
      .limit(1);

    await tx.insert(orderEvents).values({
      orderId: id,
      type: "payment",
      message: `Cash collected at the door · ${formatCents(current.totalCents)}`,
      actorId: request.sessionUser?.id ?? null,
      payload: {
        method: "cod",
        gateway: "cash",
        outcome: "cash_collected",
        amountCents: current.totalCents,
        invoiceNo: invoiceRows[0]?.invoiceNo,
        transactionId: payment?.id,
      },
    });

    return row;
  });

  await recordAudit(request, {
    action: "order.cash_collected",
    entity: "order",
    entityId: id,
    summary: `Cash collected on ${current.orderNo}`,
    payload: { amountCents: current.totalCents },
  });

  const view = await orderView(current.orderNo);
  if (view?.customerEmail)
    void sendMail({ to: view.customerEmail, ...paymentReceiptMail(view) });

  response.json(updated);
  return;
}
