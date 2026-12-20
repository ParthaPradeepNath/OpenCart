import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { pageOf, paginationSchema, CUSTOMER_SEGMENTS } from "@opencart/shared";
import { z } from "zod";
import { recordAudit } from "../lib/audit";
import { db } from "../db/client";
import { customers, orders } from "../db/schema";
import { requireRole } from "../lib/guards";
import type { ShippingAddress } from "../db/schema";

const updateSchema = z.object({
  segment: z.enum(CUSTOMER_SEGMENTS).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  notes: z.string().max(2000).nullable().optional(),
  emailOptIn: z.boolean().optional(),
});

const PUBLIC_EMAIL = "anonymised@example.invalid";

export async function customerRoutes(app: FastifyInstance) {
  app.get("/customers", async (request) => {
    const query = paginationSchema.parse(request.query);
    const filters = (request.query as { q?: string; segment?: string });

    const where: SQL[] = [];
    if (filters.q) {
      const term = `%${filters.q}%`;
      const match = or(ilike(customers.name, term), ilike(customers.email, term));
      if (match) where.push(match);
    }
    if (filters.segment && CUSTOMER_SEGMENTS.includes(filters.segment as (typeof CUSTOMER_SEGMENTS)[number])) {
      where.push(sql`${customers.segment}::text = ${filters.segment}`);
    }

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
      .orderBy(desc(sql`coalesce(sum(${orders.totalCents}) filter (where ${orders.status}::text in ('paid', 'shipped', 'delivered')), 0)`))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize);

    const totalRow = await db.select({ count: sql<number>`count(*)::int` }).from(customers).where(clause);

    return pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize);
  });

  app.get("/customers/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const rows = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    const customer = rows[0];
    if (!customer) return reply.code(404).send({ error: { message: "Customer not found" } });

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

    const paid = history.filter((order) => ["paid", "shipped", "delivered"].includes(order.status));
    const spentCents = paid.reduce((sum, order) => sum + order.totalCents, 0);

    const addresses = new Map<string, ShippingAddress>();
    for (const order of history) {
      if (!order.shippingAddress) continue;
      const key = `${order.shippingAddress.line1}|${order.shippingAddress.postalCode}`;
      if (!addresses.has(key)) addresses.set(key, order.shippingAddress);
    }

    return {
      ...customer,
      orders: history,
      stats: {
        orderCount: history.length,
        paidOrderCount: paid.length,
        spentCents,
        averageOrderCents: paid.length === 0 ? 0 : Math.round(spentCents / paid.length),
        lastOrderAt: history[0]?.createdAt ?? null,
      },
      addresses: [...addresses.values()],
    };
  });

  app.patch("/customers/:id", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin", "support"])) return;
    const { id } = request.params as { id: string };
    const input = updateSchema.safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Invalid customer update", issues: input.error.issues } });

    const [updated] = await db.update(customers).set(input.data).where(eq(customers.id, id)).returning();
    if (!updated) return reply.code(404).send({ error: { message: "Customer not found" } });
    await recordAudit(request, {
      action: "customer.update",
      entity: "customer",
      entityId: id,
      summary: `Updated ${updated.name}`,
      payload: input.data as Record<string, unknown>,
    });
    return updated;
  });

  app.post("/customers/:id/anonymise", async (request, reply) => {
    if (!requireRole(request, reply, ["owner"])) return;
    const { id } = request.params as { id: string };
    const rows = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    const customer = rows[0];
    if (!customer) return reply.code(404).send({ error: { message: "Customer not found" } });
    if (customer.anonymisedAt) return reply.code(409).send({ error: { message: "This customer is already anonymised" } });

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

    return updated;
  });
}
