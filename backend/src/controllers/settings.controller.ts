import { pageOf, paginationSchema } from "@opencart/shared";
import { desc, eq, sql } from "drizzle-orm";
import type { Request, Response } from "express";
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

export async function getSettings(_request: Request, response: Response) {
  const settings = await readSettings();
  response.json(settings);
  return;
}

export async function patchSettings(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const body = request.body as { section?: string; values?: unknown };
  if (!body.section || body.values === undefined) {
    response
      .status(422)
      .json({ error: { message: "section and values are required" } });
    return;
  }

  const parsed =
    body.section === "store"
      ? storeSchema.safeParse(body.values)
      : body.section === "notifications"
        ? notificationsSchema.safeParse(body.values)
        : body.section === "taxes"
          ? taxesSchema.safeParse(body.values)
          : null;

  if (!parsed || !parsed.success) {
    response
      .status(422)
      .json({ error: { message: "Invalid settings payload" } });
    return;
  }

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

  response.json(await readSettings());
  return;
}

export async function getTeam(_request: Request, response: Response) {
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
  response.json({ items: rows });
  return;
}

export async function patchTeamId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner"])) return;
  const { id } = request.params as { id: string };
  const parsed = z
    .object({ role: z.enum(["owner", "admin", "support"]) })
    .safeParse(request.body);
  if (!parsed.success) {
    response
      .status(422)
      .json({ error: { message: "Role must be owner, admin or support" } });
    return;
  }
  if (id === request.sessionUser?.id && parsed.data.role !== "owner") {
    response
      .status(409)
      .json({ error: { message: "You can’t remove your own owner role" } });
    return;
  }

  const [updated] = await db
    .update(user)
    .set({ role: parsed.data.role })
    .where(eq(user.id, id))
    .returning({ id: user.id, name: user.name, role: user.role });
  if (!updated) {
    response.status(404).json({ error: { message: "Teammate not found" } });
    return;
  }

  await recordAudit(request, {
    action: "team.role",
    entity: "user",
    entityId: id,
    summary: `Set ${updated.name} to ${updated.role}`,
  });
  response.json(updated);
  return;
}

export async function getAudit(request: Request, response: Response) {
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
  response.json(
    pageOf(rows, totalRow[0]?.count ?? 0, query.page, query.pageSize)
  );
  return;
}

export async function getSettingsExport(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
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

  response.json({
    exportedAt: new Date().toISOString(),
    counts: {
      products: productCount[0]?.count ?? 0,
      orders: orderCount[0]?.count ?? 0,
      customers: customerCount[0]?.count ?? 0,
      invoices: invoiceCount[0]?.count ?? 0,
      discounts: discountCount[0]?.count ?? 0,
    },
    settings: await readSettings(),
  });
  return;
}
