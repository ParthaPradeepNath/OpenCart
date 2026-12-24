import { contentListQuerySchema } from "@opencart/shared";
import { and, desc, eq, ilike, sql } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import { contentPages } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { contentSchema } from "../validators/content";

export async function getContent(request: Request, response: Response) {
  const { status, kind, q } = contentListQuerySchema.parse(request.query);
  const filters = [];
  if (status !== "all") filters.push(eq(contentPages.status, status));
  if (kind !== "all") filters.push(eq(contentPages.kind, kind));
  if (q) filters.push(ilike(contentPages.title, `%${q}%`));

  const rows = await db
    .select()
    .from(contentPages)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(contentPages.updatedAt));

  response.json({ items: rows });
  return;
}

export async function getContentId(request: Request, response: Response) {
  const { id } = request.params as { id: string };
  const rows = await db
    .select()
    .from(contentPages)
    .where(eq(contentPages.id, id))
    .limit(1);
  if (!rows[0]) {
    response.status(404).json({ error: { message: "Page not found" } });
    return;
  }
  response.json(rows[0]);
  return;
}

export async function postContent(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const input = contentSchema.safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Check the form", issues: input.error.issues },
    });
    return;
  }

  const clash = await db
    .select({ id: contentPages.id })
    .from(contentPages)
    .where(eq(contentPages.slug, input.data.slug))
    .limit(1);
  if (clash.length > 0) {
    response
      .status(409)
      .json({ error: { message: "That slug is already used" } });
    return;
  }

  const [created] = await db
    .insert(contentPages)
    .values({
      ...input.data,
      publishedAt: input.data.status === "published" ? new Date() : null,
    })
    .returning();

  await recordAudit(request, {
    action: "content.create",
    entity: "content",
    entityId: created?.id,
    summary: `Created ${input.data.kind} “${input.data.title}”`,
  });

  response.status(201).json(created);
  return;
}

export async function patchContentId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = contentSchema.partial().safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Check the form", issues: input.error.issues },
    });
    return;
  }

  const before = await db
    .select()
    .from(contentPages)
    .where(eq(contentPages.id, id))
    .limit(1);
  if (!before[0]) {
    response.status(404).json({ error: { message: "Page not found" } });
    return;
  }

  const publishedAt =
    input.data.status === "published" && before[0].status !== "published"
      ? new Date()
      : before[0].publishedAt;

  const [updated] = await db
    .update(contentPages)
    .set({ ...input.data, publishedAt, updatedAt: new Date() })
    .where(eq(contentPages.id, id))
    .returning();

  await recordAudit(request, {
    action:
      input.data.status === "published" ? "content.publish" : "content.update",
    entity: "content",
    entityId: id,
    summary: `${input.data.status === "published" ? "Published" : "Updated"} “${before[0].title}”`,
    payload: {
      before: { status: before[0].status, title: before[0].title },
      after: { status: updated?.status },
    },
  });

  response.json(updated);
  return;
}

export async function deleteContentId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const [deleted] = await db
    .delete(contentPages)
    .where(eq(contentPages.id, id))
    .returning({ id: contentPages.id, title: contentPages.title });
  if (!deleted) {
    response.status(404).json({ error: { message: "Page not found" } });
    return;
  }

  await recordAudit(request, {
    action: "content.delete",
    entity: "content",
    entityId: id,
    summary: `Deleted “${deleted.title}”`,
  });
  response.json({ ok: true });
  return;
}

export async function getContentCounts(_request: Request, response: Response) {
  const rows = await db
    .select({ status: contentPages.status, count: sql<number>`count(*)::int` })
    .from(contentPages)
    .groupBy(contentPages.status);
  response.json({ items: rows });
  return;
}
