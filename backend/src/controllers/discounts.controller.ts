import { pageOf, paginationSchema } from "@opencart/shared";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import { discounts } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { statusOf } from "../services/discounts.service";
import { discountInputSchema } from "../validators/discounts";

export async function getDiscounts(request: FastifyRequest) {
  const query = paginationSchema.parse(request.query);
  const { q, status } = request.query as { q?: string; status?: string };

  const where: SQL[] = [];
  if (q) where.push(ilike(discounts.code, `%${q}%`));

  const clause = where.length > 0 ? and(...where) : undefined;
  const rows = await db
    .select()
    .from(discounts)
    .where(clause)
    .orderBy(desc(discounts.createdAt));
  const decorated = rows.map((row) => ({ ...row, status: statusOf(row) }));
  const filtered =
    status && status !== "all"
      ? decorated.filter((row) => row.status === status)
      : decorated;

  const start = (query.page - 1) * query.pageSize;
  return pageOf(
    filtered.slice(start, start + query.pageSize),
    filtered.length,
    query.page,
    query.pageSize
  );
}

export async function postDiscounts(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const input = discountInputSchema.safeParse(request.body);
  if (!input.success)
    return reply.code(422).send({
      error: { message: "Check the form", issues: input.error.issues },
    });

  const existing = await db
    .select({ id: discounts.id })
    .from(discounts)
    .where(eq(discounts.code, input.data.code))
    .limit(1);
  if (existing.length > 0)
    return reply
      .code(409)
      .send({ error: { message: "That code already exists" } });

  const { startsAt, endsAt, ...rest } = input.data;
  const [created] = await db
    .insert(discounts)
    .values({
      ...rest,
      startsAt: new Date(startsAt),
      endsAt: endsAt ? new Date(endsAt) : null,
    })
    .returning();

  if (!created)
    return reply
      .code(500)
      .send({ error: { message: "Could not create the discount" } });
  await recordAudit(request, {
    action: "discount.create",
    entity: "discount",
    entityId: created.id,
    summary: `Created code ${created.code}`,
  });
  return reply.code(201).send({ ...created, status: statusOf(created) });
}

export async function patchDiscountsId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = discountInputSchema.partial().safeParse(request.body);
  if (!input.success)
    return reply.code(422).send({
      error: { message: "Check the form", issues: input.error.issues },
    });

  const { startsAt, endsAt, ...rest } = input.data;
  const [updated] = await db
    .update(discounts)
    .set({
      ...rest,
      ...(startsAt ? { startsAt: new Date(startsAt) } : {}),
      ...(endsAt === undefined
        ? {}
        : { endsAt: endsAt ? new Date(endsAt) : null }),
      updatedAt: new Date(),
    })
    .where(eq(discounts.id, id))
    .returning();

  if (!updated)
    return reply.code(404).send({ error: { message: "Discount not found" } });
  await recordAudit(request, {
    action: "discount.update",
    entity: "discount",
    entityId: id,
    summary: `Updated code ${updated.code}`,
  });
  return { ...updated, status: statusOf(updated) };
}

export async function deleteDiscountsId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const [deleted] = await db
    .delete(discounts)
    .where(eq(discounts.id, id))
    .returning({ id: discounts.id });
  if (!deleted)
    return reply.code(404).send({ error: { message: "Discount not found" } });
  await recordAudit(request, {
    action: "discount.delete",
    entity: "discount",
    entityId: id,
    summary: `Deleted code ${deleted.id}`,
  });
  return { ok: true };
}

export async function getDiscountsSummary(request: FastifyRequest) {
  const rows = await db.select().from(discounts);
  const decorated = rows.map((row) => statusOf(row));
  return {
    total: rows.length,
    active: decorated.filter((status) => status === "active").length,
    scheduled: decorated.filter((status) => status === "scheduled").length,
    redemptions: rows.reduce((sum, row) => sum + row.usedCount, 0),
  };
}

export async function getDiscountsAvailable(request: FastifyRequest) {
  const now = new Date();
  const rows = await db
    .select({
      id: discounts.id,
      code: discounts.code,
      type: discounts.type,
      value: discounts.value,
    })
    .from(discounts)
    .where(
      and(
        eq(discounts.enabled, true),
        sql`${discounts.startsAt} <= ${now}`,
        or(sql`${discounts.endsAt} is null`, sql`${discounts.endsAt} >= ${now}`)
      )
    );
  return { items: rows };
}
