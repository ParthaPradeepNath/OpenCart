import type { StoreOrderView } from "@opencart/shared";
import { describe, expect, it } from "vitest";

import {
  orderCancelledMail,
  orderLink,
  orderPlacedMail,
  orderShippedMail,
  passwordResetMail,
  paymentReceiptMail,
  refundMail,
} from "./email-templates";

const order: StoreOrderView = {
  orderNo: "#12757",
  createdAt: "2026-12-22T10:00:00.000Z",
  status: "paid",
  paymentStatus: "paid",
  paymentMethod: "card",
  shippingMethod: "standard",
  subtotalCents: 100_000,
  shippingCents: 9_900,
  taxCents: 18_000,
  discountCents: 10_000,
  totalCents: 117_900,
  customerName: "Asha Rao",
  customerEmail: "asha@example.com",
  shippingAddress: {
    line1: "12 MG Road",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560001",
    country: "India",
  },
  carrier: "BlueDart",
  trackingNo: "BD123456",
  paidAt: "2026-12-22T10:05:00.000Z",
  shippedAt: null,
  deliveredAt: null,
  invoiceNo: "INV-2026-1151",
  invoiceIssuedAt: "2026-12-22T10:05:00.000Z",
  items: [
    {
      productId: "p1",
      slug: "desk-lamp",
      name: "Desk Lamp",
      sku: "LAMP-1",
      qty: 2,
      unitPriceCents: 50_000,
      stock: 4,
      imageUrl: null,
      imageSrcSet: null,
    },
  ],
  events: [],
};

describe("order emails", () => {
  it("shows the order summary, tax and invoice on the receipt", () => {
    const mail = paymentReceiptMail(order);
    expect(mail.subject).toContain("INV-2026-1151");
    expect(mail.html).toContain("INV-2026-1151");
    expect(mail.html).toContain("Tax");
    expect(mail.html).toContain("₹180");
    expect(mail.text).toContain("Total ₹1,179");
    expect(mail.html).toContain("Desk Lamp");
  });

  it("links the buyer back to their order with the token", () => {
    const link = orderLink(order.orderNo, "abc123");
    expect(link).toContain("/order/%2312757?t=abc123");
    expect(orderPlacedMail(order, "abc123").html).toContain(link);
  });

  it("mentions cash on delivery when the order is pay-on-delivery", () => {
    const mail = orderPlacedMail({ ...order, paymentMethod: "cod" }, "abc");
    expect(mail.text).toContain("Pay in cash");
  });

  it("includes tracking on shipped mail and the amount on refunds", () => {
    expect(orderShippedMail(order).html).toContain("BD123456");
    expect(orderCancelledMail(order).subject).toContain(order.orderNo);
    const refund = refundMail(order, 117_900, true);
    expect(refund.text).toContain("in full");
    expect(refund.html).toContain("₹1,179");
    expect(refundMail(order, 20_000, false).text).toContain("₹200");
  });

  it("renders a password reset link", () => {
    const mail = passwordResetMail("Asha", "https://shop.test/reset?token=1");
    expect(mail.html).toContain("https://shop.test/reset?token=1");
    expect(mail.text).toContain("https://shop.test/reset?token=1");
  });
});
