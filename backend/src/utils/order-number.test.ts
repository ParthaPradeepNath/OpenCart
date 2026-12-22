import { describe, expect, it } from "vitest";

import {
  matchesOrderToken,
  normalizeOrderNo,
  publicOrderNo,
  signOrderToken,
} from "./order-number";

describe("normalizeOrderNo", () => {
  it("adds a single leading hash", () => {
    expect(normalizeOrderNo("OC-1001")).toBe("#OC-1001");
    expect(normalizeOrderNo("#OC-1001")).toBe("#OC-1001");
  });
});

describe("publicOrderNo", () => {
  it("strips the leading hash", () => {
    expect(publicOrderNo("#OC-1001")).toBe("OC-1001");
    expect(publicOrderNo("OC-1001")).toBe("OC-1001");
  });
});

describe("order tokens", () => {
  it("signs an order number deterministically", () => {
    const token = signOrderToken("OC-1001");

    expect(token).toHaveLength(18);
    expect(signOrderToken("#OC-1001")).toBe(token);
  });

  it("matches the token against public and normalized order numbers", () => {
    const token = signOrderToken("OC-1001");

    expect(matchesOrderToken("OC-1001", token)).toBe(true);
    expect(matchesOrderToken("#OC-1001", token)).toBe(true);
  });

  it("rejects tampered or missing tokens", () => {
    const token = signOrderToken("OC-1001");

    expect(matchesOrderToken("OC-1002", token)).toBe(false);
    expect(matchesOrderToken("OC-1001", undefined)).toBe(false);
    expect(matchesOrderToken("OC-1001", "")).toBe(false);
    expect(matchesOrderToken("OC-1001", "short")).toBe(false);
    expect(
      matchesOrderToken(
        "OC-1001",
        token.slice(0, -1) + (token.endsWith("a") ? "b" : "a")
      )
    ).toBe(false);
  });
});
