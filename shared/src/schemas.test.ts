import { describe, expect, it } from "vitest";

import {
  pageOf,
  paginationSchema,
  productInputSchema,
  productListQuerySchema,
} from "./schemas";

describe("pageOf", () => {
  it("computes the page count from the total", () => {
    expect(pageOf([1, 2], 45, 1, 20)).toEqual({
      items: [1, 2],
      total: 45,
      page: 1,
      pageSize: 20,
      pageCount: 3,
    });
  });

  it("never reports zero pages", () => {
    expect(pageOf([], 0, 1, 20).pageCount).toBe(1);
  });
});

describe("paginationSchema", () => {
  it("defaults to the first page of twenty", () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it("coerces numeric strings from query params", () => {
    expect(paginationSchema.parse({ page: "3", pageSize: "100" })).toEqual({
      page: 3,
      pageSize: 100,
    });
  });

  it("rejects out-of-range values", () => {
    expect(paginationSchema.safeParse({ page: 0 }).success).toBe(false);
    expect(paginationSchema.safeParse({ pageSize: 101 }).success).toBe(false);
    expect(paginationSchema.safeParse({ page: 1.5 }).success).toBe(false);
  });
});

describe("productInputSchema", () => {
  const minimal = {
    name: "  Linen Shirt  ",
    slug: "linen-shirt",
    sku: " SKU-1 ",
    priceCents: 9_900,
    stock: 3,
  };

  it("trims text and applies defaults", () => {
    const parsed = productInputSchema.parse(minimal);

    expect(parsed.name).toBe("Linen Shirt");
    expect(parsed.sku).toBe("SKU-1");
    expect(parsed.description).toBe("");
    expect(parsed.status).toBe("draft");
    expect(parsed.tags).toEqual([]);
    expect(parsed.categoryId).toBeNull();
    expect(parsed.lowStockThreshold).toBe(10);
  });

  it("rejects slugs that are not lowercase-dashed", () => {
    expect(
      productInputSchema.safeParse({ ...minimal, slug: "Linen Shirt" }).success
    ).toBe(false);
    expect(
      productInputSchema.safeParse({ ...minimal, slug: "Linen_Shirt" }).success
    ).toBe(false);
  });

  it("rejects negative or fractional money and stock", () => {
    expect(
      productInputSchema.safeParse({ ...minimal, priceCents: -1 }).success
    ).toBe(false);
    expect(
      productInputSchema.safeParse({ ...minimal, priceCents: 9.5 }).success
    ).toBe(false);
    expect(
      productInputSchema.safeParse({ ...minimal, stock: -3 }).success
    ).toBe(false);
  });
});

describe("productListQuerySchema", () => {
  it("defaults sorting to newest first", () => {
    const parsed = productListQuerySchema.parse({});

    expect(parsed.sort).toBe("created_at");
    expect(parsed.order).toBe("desc");
    expect(parsed.page).toBe(1);
  });

  it("rejects unknown sort columns", () => {
    expect(productListQuerySchema.safeParse({ sort: "revenue" }).success).toBe(
      false
    );
  });
});
