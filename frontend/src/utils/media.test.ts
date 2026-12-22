import { describe, expect, it } from "vitest";

import { categoryCover } from "./media";

describe("categoryCover", () => {
  it("returns a cover for known categories", () => {
    expect(categoryCover("audio")).toMatch(
      /^https:\/\/images\.unsplash\.com\//
    );
  });

  it("returns null for unknown or missing categories", () => {
    expect(categoryCover("nope")).toBeNull();
    expect(categoryCover(null)).toBeNull();
    expect(categoryCover(undefined)).toBeNull();
  });
});
