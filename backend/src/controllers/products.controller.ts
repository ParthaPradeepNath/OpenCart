import type { ProductListItem } from "@opencart/shared";
import {
  pageOf,
  productInputSchema,
  productListQuerySchema,
} from "@opencart/shared";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { db } from "../db/client";
import { categories, orderItems, products } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { requireRole } from "../middleware/require-role";
import { orderItemAlias, SORT_COLUMNS } from "../services/products.service";

export async function getProducts(request: FastifyRequest) {
  const query = productListQuerySchema.parse(request.query);
  const filters: SQL[] = [];
  if (query.q) {
    const term = `%${query.q}%`;
    const match = or(
      ilike(products.name, term),
      ilike(products.sku, term),
      ilike(products.slug, term)
    );
    if (match) filters.push(match);
  }
  if (query.status) filters.push(eq(products.status, query.status));
  if (query.categoryId) filters.push(eq(products.categoryId, query.categoryId));

  const where = filters.length > 0 ? and(...filters) : undefined;
  const direction = query.order === "asc" ? asc : desc;

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        sku: products.sku,
        imageUrl: products.imageUrl,
        priceCents: products.priceCents,
        stock: products.stock,
        status: products.status,
        rating: products.rating,
        categoryName: categories.name,
        unitsSold: sql<number>`coalesce(sum(${orderItemAlias.qty}), 0)::int`,
        revenueCents: sql<number>`coalesce(sum(${orderItemAlias.qty} * ${orderItemAlias.unitPriceCents}), 0)::int`,
      })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .leftJoin(orderItemAlias, eq(orderItemAlias.productId, products.id))
      .where(where)
      .groupBy(products.id, categories.name)
      .orderBy(direction(SORT_COLUMNS[query.sort]))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(where),
  ]);

  return pageOf(
    rows as ProductListItem[],
    totalRow[0]?.count ?? 0,
    query.page,
    query.pageSize
  );
}

export async function getProductsId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const { id } = request.params as { id: string };
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  const product = rows[0];
  if (!product)
    return reply.code(404).send({ error: { message: "Product not found" } });
  return product;
}

export async function getCategories(request: FastifyRequest) {
  const rows = await db.select().from(categories).orderBy(asc(categories.name));
  return { items: rows };
}

export async function postProducts(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const input = productInputSchema.safeParse(request.body);
  if (!input.success)
    return reply.code(422).send({
      error: { message: "Check the form", issues: input.error.issues },
    });

  const existing = await db
    .select({ id: products.id })
    .from(products)
    .where(
      or(eq(products.sku, input.data.sku), eq(products.slug, input.data.slug))
    )
    .limit(1);
  if (existing.length > 0)
    return reply.code(409).send({
      error: { message: "A product with that SKU or slug already exists" },
    });

  const [created] = await db.insert(products).values(input.data).returning();
  await recordAudit(request, {
    action: "product.create",
    entity: "product",
    entityId: created?.id,
    summary: `Created “${input.data.name}” (${input.data.status})`,
  });
  return reply.code(201).send(created);
}

export async function patchProductsId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = productInputSchema.partial().safeParse(request.body);
  if (!input.success)
    return reply.code(422).send({
      error: { message: "Check the form", issues: input.error.issues },
    });

  const [updated] = await db
    .update(products)
    .set({ ...input.data, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (!updated)
    return reply.code(404).send({ error: { message: "Product not found" } });
  await recordAudit(request, {
    action: "product.update",
    entity: "product",
    entityId: id,
    summary: `Updated “${updated.name}”`,
  });
  return updated;
}

export async function postProductsIdArchive(
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (!requireRole(request, reply, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const [updated] = await db
    .update(products)
    .set({ status: "archived", updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (!updated)
    return reply.code(404).send({ error: { message: "Product not found" } });
  await recordAudit(request, {
    action: "product.archive",
    entity: "product",
    entityId: id,
    summary: `Archived “${updated.name}”`,
  });
  return updated;
}
