import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";

import { checkoutSchema, PAYMENT_METHOD_LABEL } from "./storefront";

function checkoutInput() {
  return {
    customer: { name: "Asha Rao", email: "asha@example.com" },
    address: {
      line1: "12 MG Road",
      city: "Bengaluru",
      region: "Karnataka",
      postalCode: "560001",
    },
    items: [{ productId: randomUUID(), qty: 2 }],
  };
}

describe("checkoutSchema", () => {
  it("applies storefront defaults", () => {
    const parsed = checkoutSchema.parse(checkoutInput());

    expect(parsed.address.country).toBe("India");
    expect(parsed.shippingMethod).toBe("standard");
    expect(parsed.paymentMethod).toBe("upi");
  });

  it("rejects an empty bag", () => {
    const result = checkoutSchema.safeParse({ ...checkoutInput(), items: [] });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Your bag is empty");
  });

  it("rejects quantities outside 1-20", () => {
    const base = checkoutInput();
    const withQty = (qty: number) => ({
      ...base,
      items: [{ productId: base.items[0]!.productId, qty }],
    });

    expect(checkoutSchema.safeParse(withQty(0)).success).toBe(false);
    expect(checkoutSchema.safeParse(withQty(21)).success).toBe(false);
    expect(checkoutSchema.safeParse(withQty(20)).success).toBe(true);
  });

  it("rejects invalid contact details", () => {
    const result = checkoutSchema.safeParse({
      ...checkoutInput(),
      customer: { name: "A", email: "not-an-email" },
    });

    expect(result.success).toBe(false);
  });

  it("accepts cash on delivery", () => {
    const parsed = checkoutSchema.parse({
      ...checkoutInput(),
      paymentMethod: "cod",
    });

    expect(PAYMENT_METHOD_LABEL[parsed.paymentMethod]).toBe("Cash on delivery");
  });
});
