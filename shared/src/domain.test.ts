import { describe, expect, it } from "vitest";

import {
  canTransition,
  ORDER_STATUS_LABEL,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from "./domain";

describe("canTransition", () => {
  it("allows the happy path through fulfilment", () => {
    expect(canTransition("pending_payment", "paid")).toBe(true);
    expect(canTransition("paid", "shipped")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
    expect(canTransition("delivered", "refunded")).toBe(true);
  });

  it("allows cancelling before shipment only", () => {
    expect(canTransition("pending_payment", "cancelled")).toBe(true);
    expect(canTransition("paid", "cancelled")).toBe(true);
    expect(canTransition("shipped", "cancelled")).toBe(false);
    expect(canTransition("delivered", "cancelled")).toBe(false);
  });

  it("treats cancelled and refunded orders as terminal", () => {
    for (const status of ORDER_STATUSES) {
      expect(canTransition("cancelled", status)).toBe(false);
      expect(canTransition("refunded", status)).toBe(false);
    }
  });

  it("never moves backwards", () => {
    expect(canTransition("shipped", "paid")).toBe(false);
    expect(canTransition("delivered", "shipped")).toBe(false);
    expect(canTransition("paid", "pending_payment")).toBe(false);
  });
});

describe("status labels", () => {
  it("labels every order status", () => {
    for (const status of ORDER_STATUSES)
      expect(ORDER_STATUS_LABEL[status]).toEqual(expect.any(String));
  });

  it("exposes the payment statuses", () => {
    expect(PAYMENT_STATUSES).toContain("partially_refunded");
  });
});
