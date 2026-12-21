import { pageOf, paginationSchema } from "@opencart/shared";
import { desc, eq, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

import { db } from "../db/client";
import {
  auditLog,
  customers,
  discounts,
  invoices,
  orders,
  products,
  storeSettings,
  user,
} from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { readSettings } from "../services/settings.service";
import type { SettingsShape } from "../services/settings.service";
import {
  notificationsSchema,
  storeSchema,
  taxesSchema,
} from "../validators/settings";

export async function getSettings(request: FastifyRequest) {
  const settings = await readSettings();
  return settings;
}

export async function patchSettings(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const body = request.body as { section?: string; values?: unknown };
  if (!body.section || body.values === undefined)
    return reply
      .code(422)
      .send({ error: { message: "section and values are required" } });

  const parsed =
    body.section === "store"
      ? storeSchema.safeParse(body.values)
      : body.section === "notifications"
        ? notificationsSchema.safeParse(body.values)
        : body.section === "taxes"
          ? taxesSchema.safeParse(body.values)
          : null;

  if (!parsed || !parsed.success)
    return reply
      .code(422)
      .send({ error: { message: "Invalid settings payload" } });

  const current = await readSettings();
  const payload =
    body.section === "taxes"
      ? (parsed.data as Record<string, unknown>)
      : {
          ...(current[body.section as keyof SettingsShape] as Record<
            string,
            unknown
          >),
          ...(parsed.data as Record<string, unknown>),
        };

  await db
    .insert(storeSettings)
    .values({ key: body.section, value: payload })
    .onConflictDoUpdate({
      target: storeSettings.key,
      set: { value: payload, updatedAt: new Date() },
    });

  await recordAudit(request, {
    action: "settings.update",
    entity: "settings",
    entityId: body.section,
    summary: `Updated ${body.section} settings`,
  });

  return readSettings();
}

export async function getTeam(request: FastifyRequest) {
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt));
  return { items: rows };
}

export async function patchTeamId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner"])) return;
  const { id } = request.params as { id: string };
  const parsed = z
    .object({ role: z.enum(["owner", "admin", "support"]) })
    .safeParse(request.body);
  if (!parsed.success)
    return reply
      .code(422)
      .send({ error: { message: "Role must be owner, admin or support" } });
  if (id === request.sessionUser?.id && parsed.data.role !== "owner") {
    return reply
      .code(409)
      .send({ error: { message: "You can’t remove your own owner role" } });
  }

  const [updated] = await db
    .update(user)
    .set({ role: parsed.data.role })
    .where(eq(user.id, id))
    .returning({ id: user.id, name: user.name, role: user.role });
  if (!updated)
    return reply.code(404).send({ error: { message: "Teammate not found" } });

  await recordAudit(request, {
    action: "team.role",
    entity: "user",
    entityId: id,
    summary: `Set ${updated.name} to ${updated.role}`,
  });
  return updated;
}

export async function getAudit(request: FastifyRequest) {
  const query = paginationSchema.parse(request.query);
  const [rows, totalRow] = await Promise.all([
    db
      .select()
      .from(auditLog)
      .orderBy(desc(auditLog.createdAt))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.select({ count: sql<number>`count(*)::int` }).from(auditLog),
  ]);
  return pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize);
}

export async function getSettingsExport(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const [productCount, orderCount, customerCount, invoiceCount, discountCount] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(products),
      db.select({ count: sql<number>`count(*)::int` }).from(orders),
      db.select({ count: sql<number>`count(*)::int` }).from(customers),
      db.select({ count: sql<number>`count(*)::int` }).from(invoices),
      db.select({ count: sql<number>`count(*)::int` }).from(discounts),
    ]);

  await recordAudit(request, {
    action: "data.export",
    entity: "store",
    summary: "Exported store data manifest",
  });

  return {
    exportedAt: new Date().toISOString(),
    counts: {
      products: productCount[0]?.count ?? 0,
      orders: orderCount[0]?.count ?? 0,
      customers: customerCount[0]?.count ?? 0,
      invoices: invoiceCount[0]?.count ?? 0,
      discounts: discountCount[0]?.count ?? 0,
    },
    settings: await readSettings(),
  };
}
