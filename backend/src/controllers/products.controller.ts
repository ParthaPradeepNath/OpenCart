import type { ProductListItem } from "@opencart/shared";
import {
  pageOf,
  productInputSchema,
  productListQuerySchema,
} from "@opencart/shared";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import { categories, products } from "../db/schema";
import { recordAudit } from "../lib/audit";
import { detectImage, MAX_IMAGE_BYTES, objectKey } from "../lib/image";
import { requireRole } from "../middleware/require-role";
import { imageFields } from "../services/media.service";
import { orderItemAlias, SORT_COLUMNS } from "../services/products.service";
import { storage } from "../services/storage.service";

export async function getProducts(request: Request, response: Response) {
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
        imageKey: products.imageKey,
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

  response.json(
    pageOf(
      rows.map((row) => ({
        ...row,
        ...imageFields(row.imageKey, row.imageUrl),
      })) as ProductListItem[],
      totalRow[0]?.count ?? 0,
      query.page,
      query.pageSize
    )
  );
  return;
}

export async function getProductsId(request: Request, response: Response) {
  const { id } = request.params as { id: string };
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  const product = rows[0];
  if (!product) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }
  response.json(await withImages(product));
  return;
}

export async function getCategories(_request: Request, response: Response) {
  const rows = await db.select().from(categories).orderBy(asc(categories.name));
  response.json({
    items: rows.map((row) => ({
      ...row,
      ...imageFields(row.imageKey, null),
    })),
  });
  return;
}

export async function postProducts(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const input = productInputSchema.safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Check the form", issues: input.error.issues },
    });
    return;
  }

  const existing = await db
    .select({ id: products.id })
    .from(products)
    .where(
      or(eq(products.sku, input.data.sku), eq(products.slug, input.data.slug))
    )
    .limit(1);
  if (existing.length > 0) {
    response.status(409).json({
      error: { message: "A product with that SKU or slug already exists" },
    });
    return;
  }

  const [created] = await db.insert(products).values(input.data).returning();
  await recordAudit(request, {
    action: "product.create",
    entity: "product",
    entityId: created?.id,
    summary: `Created “${input.data.name}” (${input.data.status})`,
  });
  response.status(201).json(created && withImages(created));
  return;
}

export async function patchProductsId(request: Request, response: Response) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const input = productInputSchema.partial().safeParse(request.body);
  if (!input.success) {
    response.status(422).json({
      error: { message: "Check the form", issues: input.error.issues },
    });
    return;
  }

  const [updated] = await db
    .update(products)
    .set({ ...input.data, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (!updated) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }
  await recordAudit(request, {
    action: "product.update",
    entity: "product",
    entityId: id,
    summary: `Updated “${updated.name}”`,
  });
  response.json(await withImages(updated));
  return;
}

export async function postProductsIdArchive(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const [updated] = await db
    .update(products)
    .set({ status: "archived", updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (!updated) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }
  await recordAudit(request, {
    action: "product.archive",
    entity: "product",
    entityId: id,
    summary: `Archived “${updated.name}”`,
  });
  response.json(await withImages(updated));
  return;
}

function withImages<
  T extends { imageKey: string | null; imageUrl: string | null },
>(row: T) {
  return { ...row, ...imageFields(row.imageKey, row.imageUrl) };
}

export async function postProductsIdImage(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const body = request.body;
  if (!Buffer.isBuffer(body)) {
    response.status(415).json({
      error: { message: "Send the image file as the request body" },
    });
    return;
  }
  if (body.length === 0) {
    response.status(422).json({ error: { message: "The image is empty" } });
    return;
  }
  if (body.length > MAX_IMAGE_BYTES) {
    response.status(413).json({
      error: { message: "Images must be 5 MB or smaller" },
    });
    return;
  }
  const type = detectImage(body);
  if (!type) {
    response.status(415).json({
      error: { message: "Upload a JPEG, PNG, WebP or AVIF image" },
    });
    return;
  }

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!product) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }

  const key = objectKey("products", product.slug, body, type.ext);
  await storage.put(key, body, type.contentType);
  const [updated] = await db
    .update(products)
    .set({ imageKey: key, imageUrl: null, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (product.imageKey && product.imageKey !== key) {
    await storage.delete(product.imageKey).catch(() => undefined);
  }
  await recordAudit(request, {
    action: "product.image.upload",
    entity: "product",
    entityId: id,
    summary: `Uploaded a new image for “${product.name}”`,
  });
  response.status(201).json(withImages(updated!));
  return;
}

export async function deleteProductsIdImage(
  request: Request,
  response: Response
) {
  if (!requireRole(request, response, ["owner", "admin"])) return;
  const { id } = request.params as { id: string };
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!product) {
    response.status(404).json({ error: { message: "Product not found" } });
    return;
  }

  const [updated] = await db
    .update(products)
    .set({ imageKey: null, imageUrl: null, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  if (product.imageKey) {
    await storage.delete(product.imageKey).catch(() => undefined);
  }
  await recordAudit(request, {
    action: "product.image.remove",
    entity: "product",
    entityId: id,
    summary: `Removed the image for “${product.name}”`,
  });
  response.json(await withImages(updated!));
  return;
}
