import { desc, eq, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { db } from "../db/client";
import { customers, orderItems, orders } from "../db/schema";

export async function accountRoutes(app: FastifyInstance) {
  app.get("/account", async (request, reply) => {
    const user = request.sessionUser;
    if (!user) return reply.code(401).send({ error: { message: "Not signed in" } });

    const [customer] = await db.select().from(customers).where(eq(customers.email, user.email)).limit(1);

    const rows = customer
      ? await db
          .select({
            id: orders.id,
            orderNo: orders.orderNo,
            createdAt: orders.createdAt,
            status: orders.status,
            paymentStatus: orders.paymentStatus,
            itemCount: sql<number>`count(${orderItems.id})::int`,
            totalCents: orders.totalCents,
            trackingNo: orders.trackingNo,
            carrier: orders.carrier,
          })
          .from(orders)
          .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
          .where(eq(orders.customerId, customer.id))
          .groupBy(orders.id)
          .orderBy(desc(orders.createdAt))
          .limit(50)
      : [];

    const spend = rows
      .filter((row) => row.paymentStatus === "paid" || row.paymentStatus === "partially_refunded")
      .reduce((sum, row) => sum + row.totalCents, 0);
    const open = rows.filter((row) => row.status === "pending_payment" || row.status === "paid" || row.status === "shipped").length;

    return {
      user: { id: user.id, name: user.name, email: user.email, image: user.image ?? null, role: user.role },
      customer: customer
        ? { id: customer.id, segment: customer.segment, phone: customer.phone, since: customer.createdAt, emailOptIn: customer.emailOptIn }
        : null,
      orders: rows,
      totals: { orderCount: rows.length, lifetimeCents: spend, openCount: open },
    };
  });
}
