import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSeo } from "./use-seo";

function meta(selector: string) {
  return document.head.querySelector(selector)?.getAttribute("content");
}

describe("useSeo", () => {
  it("sets the title, description, OG tags and canonical URL", () => {
    renderHook(() =>
      useSeo({
        title: "Walnut Lamp",
        description: "A warm desk lamp.",
        path: "/product/walnut-lamp",
      })
    );

    expect(document.title).toBe("Walnut Lamp · OpenCart");
    expect(meta('meta[name="description"]')).toBe("A warm desk lamp.");
    expect(meta('meta[property="og:title"]')).toBe("Walnut Lamp · OpenCart");
    expect(meta('meta[property="og:type"]')).toBe("website");
    expect(meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(
      document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")
    ).toBe("http://localhost:3000/product/walnut-lamp");
  });

  it("adds structured data and can mark a page noindex", () => {
    renderHook(() =>
      useSeo({
        title: "Checkout",
        noindex: true,
        jsonLd: { "@type": "Product", name: "Lamp" },
      })
    );

    expect(meta('meta[name="robots"]')).toBe("noindex, nofollow");
    const script = document.getElementById("seo-jsonld");
    expect(script?.textContent).toContain('"@type":"Product"');
  });

  it("drops the robots tag when a page becomes indexable", () => {
    const first = renderHook(() => useSeo({ title: "Bag", noindex: true }));
    first.unmount();
    renderHook(() => useSeo({ title: "Shop" }));

    expect(meta('meta[name="robots"]')).toBeUndefined();
  });
});
