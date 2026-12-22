import { afterEach, describe, expect, it, vi } from "vitest";

import { api, ApiError } from "./api-client";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("returns parsed JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ items: [] }))
    );

    await expect(api.get("/api/products")).resolves.toEqual({ items: [] });
  });

  it("throws ApiError with the server message", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ error: { message: "Check the form" } }, 422)
        )
    );

    const error = await api.post("/api/products", {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: "Check the form", status: 422 });
  });

  it("accepts string error bodies", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "Nope" }, 403))
    );

    await expect(api.get("/api/products")).rejects.toMatchObject({
      message: "Nope",
      status: 403,
    });
  });

  it("resolves undefined for 204 responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    );

    await expect(api.delete("/api/products/1")).resolves.toBeUndefined();
  });

  it("drops empty query params", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal("fetch", fetchMock);

    await api.get("/api/products", { page: 2, q: "", status: undefined });

    const url = fetchMock.mock.calls[0]?.[0] as URL;
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.has("q")).toBe(false);
    expect(url.searchParams.has("status")).toBe(false);
  });
});
