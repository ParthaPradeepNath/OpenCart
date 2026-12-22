import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { makeApp, type TestApp } from "../helpers/app";
import { signUpAs } from "../helpers/auth";
import { ensureTestDb, resetDb } from "../helpers/db";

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

function pagePayload(overrides: Record<string, unknown> = {}) {
  return {
    kind: "page",
    title: "Shipping policy",
    slug: "shipping-policy",
    excerpt: "How we ship",
    body: "Orders ship within 48 hours.",
    status: "draft",
    ...overrides,
  };
}

describe("content management", () => {
  it("creates drafts and publishes them with a timestamp", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload(),
    });

    expect(created.statusCode).toBe(201);
    expect(created.json().publishedAt).toBeNull();

    const published = await app.inject({
      method: "PATCH",
      url: `/api/content/${created.json().id}`,
      headers: { cookie },
      payload: { status: "published" },
    });

    expect(published.statusCode).toBe(200);
    expect(published.json().status).toBe("published");
    expect(published.json().publishedAt).not.toBeNull();
  });

  it("rejects duplicate slugs", async () => {
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload(),
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload({ title: "Another" }),
    });

    expect(response.statusCode).toBe(409);
  });

  it("filters by status and kind", async () => {
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload(),
    });
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload({
        title: "Winter lookbook",
        slug: "winter-lookbook",
        kind: "post",
        status: "published",
      }),
    });

    const posts = await app.inject({
      method: "GET",
      url: "/api/content?kind=post&status=published",
      headers: { cookie },
    });

    expect(posts.json().items).toHaveLength(1);
    expect(posts.json().items[0].title).toBe("Winter lookbook");
  });

  it("reports status counts", async () => {
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload(),
    });
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload({
        title: "Live",
        slug: "live",
        status: "published",
      }),
    });

    const response = await app.inject({
      method: "GET",
      url: "/api/content/counts",
      headers: { cookie },
    });

    expect(response.json().items).toEqual(
      expect.arrayContaining([
        { status: "draft", count: 1 },
        { status: "published", count: 1 },
      ])
    );
  });

  it("deletes pages", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload(),
    });

    const removed = await app.inject({
      method: "DELETE",
      url: `/api/content/${created.json().id}`,
      headers: { cookie },
    });
    expect(removed.statusCode).toBe(200);

    const missing = await app.inject({
      method: "GET",
      url: `/api/content/${created.json().id}`,
      headers: { cookie },
    });
    expect(missing.statusCode).toBe(404);
  });

  it("keeps support from publishing", async () => {
    const support = await signUpAs(app, "support");

    const response = await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie: support.cookie },
      payload: pagePayload(),
    });

    expect(response.statusCode).toBe(403);
  });
});

describe("storefront pages", () => {
  it("only exposes published pages", async () => {
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload(),
    });
    await app.inject({
      method: "POST",
      url: "/api/content",
      headers: { cookie },
      payload: pagePayload({
        slug: "about",
        title: "About us",
        status: "published",
      }),
    });

    const list = await app.inject({ method: "GET", url: "/api/store/pages" });
    expect(list.json().pages).toEqual([{ title: "About us", slug: "about" }]);

    const draft = await app.inject({
      method: "GET",
      url: "/api/store/pages/shipping-policy",
    });
    expect(draft.statusCode).toBe(404);

    const live = await app.inject({
      method: "GET",
      url: "/api/store/pages/about",
    });
    expect(live.statusCode).toBe(200);
    expect(live.json().title).toBe("About us");
  });
});
