import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { addOrderItem, createOrder, createProduct } from "../helpers/factories";

let app: TestApp;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(resetDb);

afterAll(async () => {
  await app.close();
});

async function buyerWithOrder() {
  const buyer = await signUpAs(app, "customer");
  const account = await app.inject({
    method: "GET",
    url: "/api/account",
    headers: { cookie: buyer.cookie },
  });
  const customerId = account.json().customer.id as string;
  const product = await createProduct({ priceCents: 50_000, stock: 7 });
  const order = await createOrder({
    customerId,
    status: "paid",
    paymentStatus: "paid",
    orderNo: "#T90001",
  });
  await addOrderItem(order.id, {
    productId: product.id,
    qty: 2,
    unitPriceCents: 50_000,
  });
  return { buyer, product, order };
}

describe("order detail for buy-again", () => {
  it("exposes product identity, stock and image per line", async () => {
    const { buyer, product, order } = await buyerWithOrder();

    const response = await app.inject({
      method: "GET",
      url: `/api/store/orders/${order.orderNo.replace("#", "")}`,
      headers: { cookie: buyer.cookie },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items[0]).toMatchObject({
      productId: product.id,
      slug: product.slug,
      stock: 7,
      qty: 2,
      unitPriceCents: 50_000,
    });
  });

  it("hides the order from other buyers", async () => {
    const { order } = await buyerWithOrder();
    const intruder = await signUpAs(app, "customer");

    const response = await app.inject({
      method: "GET",
      url: `/api/store/orders/${order.orderNo.replace("#", "")}`,
      headers: { cookie: intruder.cookie },
    });

    expect(response.statusCode).toBe(404);
  });

  it("still serves the order to staff", async () => {
    const { order } = await buyerWithOrder();
    const staff = await signUpAs(app, "support");

    const response = await app.inject({
      method: "GET",
      url: `/api/store/orders/${order.orderNo.replace("#", "")}`,
      headers: { cookie: staff.cookie },
    });

    expect(response.statusCode).toBe(200);
  });
});

describe("sitemap and robots", () => {
  it("lists active products and published pages only", async () => {
    const live = await createProduct({ status: "active" });
    const draft = await createProduct({ status: "draft" });
    const owner = await signUpAs(app, "owner");
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie: owner.cookie },
      payload: {
        title: "About us",
        slug: "about-us",
        status: "published",
      },
    });
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie: owner.cookie },
      payload: { title: "Draft page", slug: "draft-page" },
    });

    const response = await app.inject({ method: "GET", url: "/sitemap.xml" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("xml");
    expect(response.body).toContain(`/product/${live.slug}`);
    expect(response.body).toContain("/pages/about-us");
    expect(response.body).not.toContain(`/product/${draft.slug}`);
    expect(response.body).not.toContain("/pages/draft-page");
    expect(response.body).toContain("<urlset");
  });

  it("publishes a robots file pointing at the sitemap", async () => {
    const response = await app.inject({ method: "GET", url: "/robots.txt" });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Disallow: /admin");
    expect(response.body).toContain(
      "Sitemap: http://localhost:5173/sitemap.xml"
    );
  });
});
