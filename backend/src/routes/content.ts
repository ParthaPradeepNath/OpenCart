import { and, desc, eq, ilike, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../db/client";
import { contentPages } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../lib/guards";

const contentSchema = z.object({
  kind: z.enum(["page", "post"]).default("page"),
  title: z.string().trim().min(1, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes"),
  excerpt: z.string().trim().max(320).default(""),
  body: z.string().max(40_000).default(""),
  status: z.enum(["draft", "published"]).default("draft"),
});

export async function contentRoutes(app: FastifyInstance) {
  app.get("/content", async (request) => {
    const { status, kind, q } = request.query as { status?: string; kind?: string; q?: string };
    const filters = [];
    if (status && status !== "all") filters.push(eq(contentPages.status, status as "draft" | "published"));
    if (kind && kind !== "all") filters.push(eq(contentPages.kind, kind as "page" | "post"));
    if (q) filters.push(ilike(contentPages.title, `%${q}%`));

    const rows = await db
      .select()
      .from(contentPages)
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(contentPages.updatedAt));

    return { items: rows };
  });

  app.get("/content/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const rows = await db.select().from(contentPages).where(eq(contentPages.id, id)).limit(1);
    if (!rows[0]) return reply.code(404).send({ error: { message: "Page not found" } });
    return rows[0];
  });

  app.post("/content", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const input = contentSchema.safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Check the form", issues: input.error.issues } });

    const clash = await db.select({ id: contentPages.id }).from(contentPages).where(eq(contentPages.slug, input.data.slug)).limit(1);
    if (clash.length > 0) return reply.code(409).send({ error: { message: "That slug is already used" } });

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

    return reply.code(201).send(created);
  });

  app.patch("/content/:id", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const { id } = request.params as { id: string };
    const input = contentSchema.partial().safeParse(request.body);
    if (!input.success) return reply.code(422).send({ error: { message: "Check the form", issues: input.error.issues } });

    const before = await db.select().from(contentPages).where(eq(contentPages.id, id)).limit(1);
    if (!before[0]) return reply.code(404).send({ error: { message: "Page not found" } });

    const publishedAt =
      input.data.status === "published" && before[0].status !== "published" ? new Date() : before[0].publishedAt;

    const [updated] = await db
      .update(contentPages)
      .set({ ...input.data, publishedAt, updatedAt: new Date() })
      .where(eq(contentPages.id, id))
      .returning();

    await recordAudit(request, {
      action: input.data.status === "published" ? "content.publish" : "content.update",
      entity: "content",
      entityId: id,
      summary: `${input.data.status === "published" ? "Published" : "Updated"} “${before[0].title}”`,
      payload: { before: { status: before[0].status, title: before[0].title }, after: { status: updated?.status } },
    });

    return updated;
  });

  app.delete("/content/:id", async (request, reply) => {
    if (!requireRole(request, reply, ["owner", "admin"])) return;
    const { id } = request.params as { id: string };
    const [deleted] = await db.delete(contentPages).where(eq(contentPages.id, id)).returning({ id: contentPages.id, title: contentPages.title });
    if (!deleted) return reply.code(404).send({ error: { message: "Page not found" } });

    await recordAudit(request, { action: "content.delete", entity: "content", entityId: id, summary: `Deleted “${deleted.title}”` });
    return { ok: true };
  });

  app.get("/content/counts", async () => {
    const rows = await db
      .select({ status: contentPages.status, count: sql<number>`count(*)::int` })
      .from(contentPages)
      .groupBy(contentPages.status);
    return { items: rows };
  });
}
