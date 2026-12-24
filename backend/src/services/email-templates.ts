import {
  formatCents,
  PAYMENT_METHOD_LABEL,
  type PaymentMethod,
  type StoreOrderView,
} from "@opencart/shared";

import { env } from "../env";

export type MailContent = {
  subject: string;
  html: string;
  text: string;
};

export function orderLink(orderNo: string, token?: string) {
  const base = env.ADMIN_ORIGIN.replace(/\/$/, "");
  const path = `/order/${encodeURIComponent(orderNo)}`;
  return token ? `${base}${path}?t=${token}` : `${base}${path}`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layout(heading: string, intro: string, body: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f6f7f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0c101b;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e8ed;border-radius:14px;padding:28px;">
      <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#98a1b2;">${escapeHtml(env.MAIL_FROM.split("<")[0]?.trim() || "OpenCart Store")}</p>
      <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25;">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 20px;font-size:13.5px;line-height:1.6;color:#5b6472;">${intro}</p>
      ${body}
      <p style="margin:24px 0 0;font-size:11px;color:#98a1b2;">You are receiving this because you placed an order with us.</p>
    </div>
  </body>
</html>`;
}

function totalsRows(view: StoreOrderView) {
  const rows: Array<[string, string]> = [
    ["Subtotal", formatCents(view.subtotalCents)],
  ];
  if (view.discountCents > 0)
    rows.push(["Discount", `−${formatCents(view.discountCents)}`]);
  rows.push([
    view.shippingMethod === "express" ? "Express shipping" : "Shipping",
    view.shippingCents === 0 ? "Free" : formatCents(view.shippingCents),
  ]);
  if (view.taxCents > 0) rows.push(["Tax", formatCents(view.taxCents)]);
  rows.push(["Total", formatCents(view.totalCents)]);
  return rows
    .map(
      ([label, value], index) =>
        `<tr><td style="padding:4px 0;font-size:13px;color:#5b6472;${
          index === rows.length - 1
            ? "font-weight:600;color:#0c101b;padding-top:10px;border-top:1px solid #e5e8ed;"
            : ""
        }">${escapeHtml(label)}</td><td style="padding:4px 0;font-size:13px;text-align:right;${
          index === rows.length - 1 ? "font-weight:600;" : ""
        }">${escapeHtml(value)}</td></tr>`
    )
    .join("");
}

function orderBlock(view: StoreOrderView, token?: string) {
  const items = view.items
    .map(
      (item) =>
        `<tr><td style="padding:4px 0;font-size:13px;">${escapeHtml(item.name)} <span style="color:#98a1b2;">× ${item.qty}</span></td><td style="padding:4px 0;font-size:13px;text-align:right;">${escapeHtml(
          formatCents(item.unitPriceCents * item.qty)
        )}</td></tr>`
    )
    .join("");

  return `<table style="width:100%;border-collapse:collapse;margin:0 0 8px;">
      <tr><td style="padding:6px 0;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#98a1b2;">Order ${escapeHtml(view.orderNo)}${view.invoiceNo ? ` · Invoice ${escapeHtml(view.invoiceNo)}` : ""}</td></tr>
      ${items}
    </table>
    <table style="width:100%;border-collapse:collapse;margin:0 0 16px;">${totalsRows(view)}</table>
    <p style="margin:0 0 4px;font-size:12.5px;"><a href="${escapeHtml(orderLink(view.orderNo, token))}" style="color:#2c6bfa;">View your order</a></p>`;
}

function orderText(view: StoreOrderView, token?: string) {
  const lines = [
    `Order ${view.orderNo}${view.invoiceNo ? ` · Invoice ${view.invoiceNo}` : ""}`,
    ...view.items.map(
      (item) =>
        `  ${item.name} × ${item.qty} — ${formatCents(item.unitPriceCents * item.qty)}`
    ),
    `Subtotal ${formatCents(view.subtotalCents)}`,
  ];
  if (view.discountCents > 0)
    lines.push(`Discount −${formatCents(view.discountCents)}`);
  lines.push(
    `Shipping ${view.shippingCents === 0 ? "Free" : formatCents(view.shippingCents)}`
  );
  if (view.taxCents > 0) lines.push(`Tax ${formatCents(view.taxCents)}`);
  lines.push(`Total ${formatCents(view.totalCents)}`);
  lines.push(`View your order: ${orderLink(view.orderNo, token)}`);
  return lines.join("\n");
}

function paymentLabel(view: StoreOrderView) {
  const method = view.paymentMethod as PaymentMethod | null;
  return method ? PAYMENT_METHOD_LABEL[method] : "your payment";
}

export function orderPlacedMail(
  view: StoreOrderView,
  token: string
): MailContent {
  const intro = `Thanks for your order. ${
    view.paymentMethod === "cod"
      ? "Pay in cash when it arrives."
      : "Complete payment to start packing it."
  }`;
  return {
    subject: `Order ${view.orderNo} is confirmed`,
    html: layout("We have your order", intro, orderBlock(view, token)),
    text: `${intro}\n\n${orderText(view, token)}`,
  };
}

export function paymentReceiptMail(view: StoreOrderView): MailContent {
  const intro = `We received ${formatCents(view.totalCents)} via ${paymentLabel(view)}.${
    view.invoiceNo
      ? ` Invoice ${view.invoiceNo} is attached to your order.`
      : ""
  }`;
  return {
    subject: `Receipt for order ${view.orderNo}${view.invoiceNo ? ` · ${view.invoiceNo}` : ""}`,
    html: layout("Payment received", intro, orderBlock(view)),
    text: `Payment received. ${intro}\n\n${orderText(view)}`,
  };
}

export function orderShippedMail(view: StoreOrderView): MailContent {
  const carrier = view.carrier ? escapeHtml(view.carrier) : "";
  const tracking = view.trackingNo ? escapeHtml(view.trackingNo) : "";
  const intro = tracking
    ? `Your order is on its way${carrier ? ` with ${carrier}` : ""}. Tracking number: <strong>${tracking}</strong>.`
    : `Your order is on its way${carrier ? ` with ${carrier}` : ""}.`;
  return {
    subject: `Order ${view.orderNo} has shipped`,
    html: layout("Your order has shipped", intro, orderBlock(view)),
    text: `Your order has shipped.\n${tracking ? `Tracking: ${tracking}\n` : ""}\n${orderText(view)}`,
  };
}

export function orderDeliveredMail(view: StoreOrderView): MailContent {
  const intro = `Your order was delivered. We would love to know how it went.`;
  return {
    subject: `Order ${view.orderNo} was delivered`,
    html: layout("Delivered", intro, orderBlock(view)),
    text: `Your order was delivered.\n\n${orderText(view)}`,
  };
}

export function orderCancelledMail(view: StoreOrderView): MailContent {
  const intro = `We cancelled order ${view.orderNo}. Any payment already taken is refunded in full.`;
  return {
    subject: `Order ${view.orderNo} was cancelled`,
    html: layout("Order cancelled", intro, orderBlock(view)),
    text: `We cancelled order ${view.orderNo}.\n\n${orderText(view)}`,
  };
}

export function refundMail(
  view: StoreOrderView,
  amountCents: number,
  full: boolean
): MailContent {
  const intro = full
    ? `We refunded ${formatCents(amountCents)} in full for order ${view.orderNo}. It should reach your account in a few working days.`
    : `We refunded ${formatCents(amountCents)} on order ${view.orderNo}. It should reach your account in a few working days.`;
  return {
    subject: `Refund issued for order ${view.orderNo}`,
    html: layout("Refund issued", intro, orderBlock(view)),
    text: `Refund issued: ${formatCents(amountCents)} on order ${view.orderNo}${full ? " (in full)" : ""}.\n\n${orderText(view)}`,
  };
}

export function passwordResetMail(name: string, url: string): MailContent {
  const intro = `We received a request to reset your password. This link works once and expires in an hour.`;
  const action = `<p style="margin:0 0 16px;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#2c6bfa;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:999px;font-size:13px;">Choose a new password</a></p><p style="margin:0;font-size:12px;color:#5b6472;">If you did not ask for this, you can ignore this email.</p>`;
  return {
    subject: "Reset your password",
    html: layout(`Hello ${escapeHtml(name || "there")}`, intro, action),
    text: `Reset your password: ${url}\n\nIf you did not ask for this, you can ignore this email.`,
  };
}
