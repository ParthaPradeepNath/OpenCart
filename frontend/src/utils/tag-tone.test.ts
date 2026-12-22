import { describe, expect, it } from "vitest";

import { tagTone } from "./tag-tone";

describe("tagTone", () => {
  it("returns a stable tone for the same tag", () => {
    expect(tagTone("audio")).toBe(tagTone("audio"));
    expect(tagTone("audio")).toMatch(/^border-\[#/);
  });

  it("is deterministic across repeated calls", () => {
    const tags = ["sale", "new", "gaming", "premium", "gift"];

    for (const tag of tags) expect(tagTone(tag)).toBe(tagTone(tag));
  });

  it("varies across a spread of tags", () => {
    const tones = new Set(
      ["a", "b", "c", "d", "e", "f", "g", "h"].map((tag) => tagTone(tag))
    );

    expect(tones.size).toBeGreaterThan(1);
  });
});
