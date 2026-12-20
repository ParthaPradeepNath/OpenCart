import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { pageOf, paginationSchema } from "@opencart/shared";
import { z } from "zod";
import { recordAudit } from "../lib/audit";
import { db } from "../db/client";
import { discounts } from "../db/schema";
import { requireRole } from "../lib/guards";

const discountInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters")
    .max(32)
    .regex(/^[A-Z0-9_-]+$/, "Uppercase letters, numbers, dashes and underscores"),
  type: z.enum(["percent", "fixed", "free_shipping"]),
  value: z.number().int().min(0).max(100_000_000),
  minSpendCents: z.number().int().min(0).default(0),
  usageLimit: z.number().int().min(1).nullable().default(null),
  perCustomerLimit: z.number().int().min(1).max(100).default(1),
  firstOrderOnly: z.boolean().default(false),
  scope: z.enum(["all", "products", "categories"]).default("all"),
  startsAt: z.string(),
  endsAt: z.string().nullable().default(null),
  enabled: z.boolean().default(true),
});

function statusOf(row: { enabled: boolean; startsAt: Date; endsAt: Date | null }): string {
  if (!row.enabled) return "disabled";
  const now = Date.now();
  if (new Date(row.startsAt).getTime() > now) return "scheduled";
  if (row.endsAt && new Date(row.endsAt).getTime() < now) return "expired";
  return "active";
}

export async function discountRoutes(app: FastifyInstance) {
  app.get("/discounts", async (request) => {
    const query = paginationSchema.parse(request.query);
    const { q, status } = request.query as { q?: string; status?: string };

    const where: SQL[] = [];
    if (q) where.push(ilike(discounts.code, `%${q}%`));

    const clause = where.length > 0 ? and(...where) : undefined;
    const rows = await db.select().from(discounts).where(clause).orderBy(desc(discounts.createdAt));
    const decorated = rows.map((row) => ({ ...row, status: statusOf(row) }));
    const filtered = status && status !== "all" ? decorated.filter((row) => row.status === status) : decorated;

    const start = (query.page - 1) * query.pageSize;
    return pageOf(filtered.slice(start, start + query.pageSize), filtered.length, query.page, query.pageSize);
  });

  app.post("/discounts", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const input = discountInputSchema.safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Check the form", issues: input.error.issues } });

    const existing = await db.select({ id: discounts.id }).from(discounts).where(eq(discounts.code, input.data.code)).limit(1);
    if (existing.length > 0) return reply.code(409).send({ error: { message: "That code already exists" } });

    const { startsAt, endsAt, ...rest } = input.data;
    const [created] = await db
      .insert(discounts)
      .values({
        ...rest,
        startsAt: new Date(startsAt),
        endsAt: endsAt ? new Date(endsAt) : null,
      })
      .returning();

    if (!created) return reply.code(500).send({ error: { message: "Could not create the discount" } });
    await recordAudit(request, { action: "discount.create", entity: "discount", entityId: created.id, summary: `Created code ${created.code}` });
    return reply.code(201).send({ ...created, status: statusOf(created) });
  });

  app.patch("/discounts/:id", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const { id } = request.params as { id: string };
    const input = discountInputSchema.partial().safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Check the form", issues: input.error.issues } });

    const { startsAt, endsAt, ...rest } = input.data;
    const [updated] = await db
      .update(discounts)
      .set({
        ...rest,
        ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
        ...(endsAt === undefined ? {} : { endsAt: endsAt ? new Date(endsAt) : null }),
        updatedAt: new Date(),
      })
      .where(eq(discounts.id, id))
      .returning();

    if (!updated) return reply.code(404).send({ error: { message: "Discount not found" } });
    await recordAudit(request, { action: "discount.update", entity: "discount", entityId: id, summary: `Updated code ${updated.code}` });
    return { ...updated, status: statusOf(updated) };
  });

  app.delete("/discounts/:id", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const { id } = request.params as { id: string };
    const [deleted] = await db.delete(discounts).where(eq(discounts.id, id)).returning({ id: discounts.id });
    if (!deleted) return reply.code(404).send({ error: { message: "Discount not found" } });
    await recordAudit(request, { action: "discount.delete", entity: "discount", entityId: id, summary: `Deleted code ${deleted.id}` });
    return { ok: true };
  });

  app.get("/discounts/summary", async () => {
    const rows = await db.select().from(discounts);
    const decorated = rows.map((row) => statusOf(row));
    return {
      total: rows.length,
      active: decorated.filter((status) => status === "active").length,
      scheduled: decorated.filter((status) => status === "scheduled").length,
      redemptions: rows.reduce((sum, row) => sum + row.usedCount, 0),
    };
  });

  app.get("/discounts/available", async () => {
    const now = new Date();
    const rows = await db
      .select({ id: discounts.id, code: discounts.code, type: discounts.type, value: discounts.value })
      .from(discounts)
      .where(
        and(
          eq(discounts.enabled, true),
          sql`${discounts.startsAt} <= ${now}`,
          or(sql`${discounts.endsAt} is null`, sql`${discounts.endsAt} >= ${now}`),
        ),
      );
    return { items: rows };
  });
}
