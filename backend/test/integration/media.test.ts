import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";
import { createProduct } from "../helpers/factories";

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);

let app: TestApp;
let cookie: string;

beforeAll(async () => {
  await ensureTestDb();
  app = await makeApp();
});

beforeEach(async () => {
  await resetDb();
  cookie = (await signUpAs(app, "owner")).cookie;
});

afterAll(async () => {
  await app.close();
});

describe("product images", () => {
  it("stores an uploaded image in object storage and returns its URL", async () => {
    const product = await createProduct({ slug: "desk-lamp" });

    const upload = await app.inject({
      method: "POST",
      url: `/api/products/${product.id}/image`,
      headers: { cookie, "content-type": "image/png" },
      payload: PNG,
    });

    expect(upload.statusCode).toBe(201);
    const body = upload.json();
    expect(body.imageKey).toMatch(/^products\/desk-lamp-[a-f0-9]{10}\.png$/);
    expect(body.imageUrl).toBeTruthy();
    expect(body.imageSrcSet).toContain("320w");

    const raw = await app.inject({
      method: "GET",
      url: `/api/media/files/${body.imageKey}`,
    });
    expect(raw.statusCode).toBe(200);
    expect(raw.headers["content-type"]).toBe("image/png");
    expect(raw.headers["cache-control"]).toContain("immutable");

    const removed = await app.inject({
      method: "DELETE",
      url: `/api/products/${product.id}/image`,
      headers: { cookie },
    });
    expect(removed.json().imageKey).toBeNull();

    const gone = await app.inject({
      method: "GET",
      url: `/api/media/files/${body.imageKey}`,
    });
    expect(gone.statusCode).toBe(404);
  });

  it("rejects bytes that are not an image", async () => {
    const product = await createProduct({ slug: "desk-lamp" });
    const response = await app.inject({
      method: "POST",
      url: `/api/products/${product.id}/image`,
      headers: { cookie, "content-type": "image/png" },
      payload: Buffer.from("plain text"),
    });

    expect(response.statusCode).toBe(415);
  });

  it("requires a session and a seller role", async () => {
    const product = await createProduct({ slug: "desk-lamp" });

    const anonymous = await app.inject({
      method: "POST",
      url: `/api/products/${product.id}/image`,
      headers: { "content-type": "image/png" },
      payload: PNG,
    });
    expect(anonymous.statusCode).toBe(401);

    const buyer = (await signUpAs(app, "buyer")).cookie;
    const denied = await app.inject({
      method: "POST",
      url: `/api/products/${product.id}/image`,
      headers: { cookie: buyer, "content-type": "image/png" },
      payload: PNG,
    });
    expect(denied.statusCode).toBe(403);
  });
});
