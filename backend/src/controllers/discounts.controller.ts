import { discountListQuerySchema, pageOf } from "@opencart/shared";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import { discounts } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { statusOf } from "../services/discounts.service";
import { discountInputSchema } from "../validators/discounts";

export async function getDiscounts(request: Request, response: Response) {
  const query = discountListQuerySchema.parse(request.query);
  const { q, status } = query;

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
    status === "all"
      ? decorated
      : decorated.filter((row) => row.status === status);

  const start = (query.page - 1) * query.pageSize;
  response.json(
    pageOf(
      filtered.slice(start, start + query.pageSize),
      filtered.length,
      query.page,
      query.pageSize
    )
  );
  return;
}

export async function postDiscounts(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const input = discountInputSchema.safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Check the form", issues: input.error.issues },
    });
    return;
  }

  const existing = await db
    .select({ id: discounts.id })
    .from(discounts)
    .where(eq(discounts.code, input.data.code))
    .limit(1);
  if (existing.length > 0) {
    response
      .status(409)
      .json({ error: { message: "That code already exists" } });
    return;
  }

  const { startsAt, endsAt, ...rest } = input.data;
  const [created] = await db
    .insert(discounts)
    .values({
      ...rest,
      startsAt: new Date(startsAt),
      endsAt: endsAt ? new Date(endsAt) : null,
    })
    .returning();

  if (!created) {
    response
      .status(500)
      .json({ error: { message: "Could not create the discount" } });
    return;
  }
  await recordAudit(request, {
    action: "discount.create",
    entity: "discount",
    entityId: created.id,
    summary: `Created code ${created.code}`,
  });
  response.status(201).json({ ...created, status: statusOf(created) });
  return;
}

export async function patchDiscountsId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = discountInputSchema.partial().safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Check the form", issues: input.error.issues },
    });
    return;
  }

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

  if (!updated) {
    response.status(404).json({ error: { message: "Discount not found" } });
    return;
  }
  await recordAudit(request, {
    action: "discount.update",
    entity: "discount",
    entityId: id,
    summary: `Updated code ${updated.code}`,
  });
  response.json({ ...updated, status: statusOf(updated) });
  return;
}

export async function deleteDiscountsId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const [deleted] = await db
    .delete(discounts)
    .where(eq(discounts.id, id))
    .returning({ id: discounts.id });
  if (!deleted) {
    response.status(404).json({ error: { message: "Discount not found" } });
    return;
  }
  await recordAudit(request, {
    action: "discount.delete",
    entity: "discount",
    entityId: id,
    summary: `Deleted code ${deleted.id}`,
  });
  response.json({ ok: true });
  return;
}

export async function getDiscountsSummary(
  _request: Request,
  response: Response
) {
  const rows = await db.select().from(discounts);
  const decorated = rows.map((row) => statusOf(row));
  response.json({
    total: rows.length,
    active: decorated.filter((status) => status === "active").length,
    scheduled: decorated.filter((status) => status === "scheduled").length,
    redemptions: rows.reduce((sum, row) => sum + row.usedCount, 0),
  });
  return;
}

export async function getDiscountsAvailable(
  _request: Request,
  response: Response
) {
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
  response.json({ items: rows });
  return;
}
