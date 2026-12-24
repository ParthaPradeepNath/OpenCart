import { afterEach, describe, expect, it, vi } from "vitest";

async function loadModule(envOverrides: Record<string, string> = {}) {
  for (const [key, value] of Object.entries(envOverrides)) {
    vi.stubEnv(key, value);
  }
  vi.resetModules();
  return await import("./media.service");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("media URLs without an image server", () => {
  it("falls back to the raw object path", async () => {
    const media = await loadModule({ MEDIA_ORIGIN: "" });
    expect(media.mediaUrl("products/earbuds.jpg")).toBe(
      "/api/media/files/products/earbuds.jpg"
    );
  });

  it("resolves key, legacy url and empty rows", async () => {
    const media = await loadModule({ MEDIA_ORIGIN: "" });
    expect(media.imageFields(null, null)).toEqual({
      imageKey: null,
      imageUrl: null,
      imageSrcSet: null,
    });
    expect(media.imageFields(null, "https://example.com/a.jpg")).toEqual({
      imageKey: null,
      imageUrl: "https://example.com/a.jpg",
      imageSrcSet: null,
    });
    const resolved = media.imageFields("products/earbuds.jpg");
    expect(resolved.imageKey).toBe("products/earbuds.jpg");
    expect(resolved.imageUrl).toBe("/api/media/files/products/earbuds.jpg");
    expect(resolved.imageSrcSet?.split(", ")).toHaveLength(
      media.IMAGE_WIDTHS.length
    );
  });
});

describe("media URLs with Imaginary", () => {
  it("asks Imaginary to resize the stored object", async () => {
    const media = await loadModule({
      MEDIA_ORIGIN: "/img",
      MEDIA_PUBLIC_ORIGIN: "/api/media/files",
      MEDIA_SOURCE_ORIGIN: "http://api:4000/api/media/files",
    });
    const url = new URL(
      media.mediaUrl("products/earbuds.jpg", 640),
      "http://shop.test"
    );

    expect(url.pathname).toBe("/img/resize");
    expect(url.searchParams.get("url")).toBe(
      "http://api:4000/api/media/files/products/earbuds.jpg"
    );
    expect(url.searchParams.get("width")).toBe("640");
    expect(url.searchParams.get("type")).toBe("webp");
    expect(url.searchParams.get("stripmeta")).toBe("true");
  });

  it("builds a width descriptor per size", async () => {
    const media = await loadModule({
      MEDIA_ORIGIN: "/img",
      MEDIA_SOURCE_ORIGIN: "http://api:4000/api/media/files",
    });
    const descriptors = media.mediaSrcSet("products/earbuds.jpg").split(", ");

    expect(descriptors).toHaveLength(4);
    expect(descriptors[0]).toMatch(/^\/img\/resize\?.*width=320.*\s320w$/);
    expect(descriptors[3]).toMatch(/width=1280.*\s1280w$/);
  });
});
