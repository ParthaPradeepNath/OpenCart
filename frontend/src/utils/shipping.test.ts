import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { deliveryWindow, shippingCentsFor } from "./shipping";

describe("shippingCentsFor", () => {
  it("charges flat shipping below the free threshold", () => {
    expect(shippingCentsFor("standard", 149_899)).toBe(9_900);
  });

  it("waives standard shipping at the threshold", () => {
    expect(shippingCentsFor("standard", 149_900)).toBe(0);
  });

  it("always charges express", () => {
    expect(shippingCentsFor("express", 500_000)).toBe(14_900);
  });
});

describe("deliveryWindow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T06:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("delivers in 1-3 days to metro pins", () => {
    expect(deliveryWindow("560001")).toMatchObject({
      minDays: 1,
      maxDays: 3,
      zone: 5,
    });
  });

  it("delivers in 2-5 days elsewhere", () => {
    expect(deliveryWindow("700001")).toMatchObject({
      minDays: 2,
      maxDays: 5,
      zone: 7,
    });
  });

  it("assumes zone 5 when no pin is provided", () => {
    expect(deliveryWindow(undefined).zone).toBe(5);
    expect(deliveryWindow("").zone).toBe(5);
  });

  it("ships express in 1-2 days", () => {
    expect(deliveryWindow("700001", "express")).toMatchObject({
      minDays: 1,
      maxDays: 2,
    });
  });

  it("returns a human readable window", () => {
    expect(deliveryWindow("560001").label).toMatch(/–/);
    expect(deliveryWindow("560001", "express").label).toMatch(/\d/);
  });
});
