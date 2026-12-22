import { describe, expect, it } from "vitest";

import {
  centsFromInput,
  centsToInput,
  formatCents,
  formatCompactCents,
} from "./money";

describe("formatCents", () => {
  it("formats whole rupees without decimals", () => {
    expect(formatCents(0)).toBe("₹0");
    expect(formatCents(123_456)).toBe("₹1,235");
  });

  it("uses Indian digit grouping", () => {
    expect(formatCents(12_345_678)).toBe("₹1,23,457");
  });

  it("keeps two decimals for other currencies", () => {
    expect(formatCents(123_456, "USD")).toBe("$1,234.56");
  });
});

describe("formatCompactCents", () => {
  it("compacts large amounts", () => {
    expect(formatCompactCents(15_000_000)).toBe("₹1.5L");
  });
});

describe("centsFromInput", () => {
  it("parses formatted currency input", () => {
    expect(centsFromInput("₹1,234.56")).toBe(123_456);
  });

  it("parses negative amounts", () => {
    expect(centsFromInput("-12.5")).toBe(-1_250);
  });

  it("treats empty or non-numeric input as zero", () => {
    expect(centsFromInput("")).toBe(0);
    expect(centsFromInput("abc")).toBe(0);
  });
});

describe("centsToInput", () => {
  it("renders cents with two decimals", () => {
    expect(centsToInput(123_456)).toBe("1234.56");
    expect(centsToInput(0)).toBe("0.00");
  });

  it("round-trips through centsFromInput", () => {
    expect(centsFromInput(centsToInput(99_900))).toBe(99_900);
  });
});
