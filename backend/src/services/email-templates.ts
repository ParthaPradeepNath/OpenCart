import {
  formatCents,
  PAYMENT_METHOD_LABEL,
  type PaymentMethod,
  type StoreOrderView,
} from "@opencart/shared";

import { env } from "../env";
import { LOGO_CID } from "./mail.service";

export type MailContent = {
  subject: string;
  html: string;
  text: string;
};

const SITE = env.ADMIN_ORIGIN.replace(/\/$/, "");
const BRAND =
  env.MAIL_FROM.split("<")[0]?.trim().replace(/"/g, "") || "OpenCart Store";
const SUPPORT_EMAIL = env.MAIL_REPLY_TO?.trim() || "hello@opencart.dev";
const LOGO_URL = `cid:${LOGO_CID}`;

const LINKS = [
  { label: "New in", href: `${SITE}/shop?sort=newest` },
  { label: "Shop", href: `${SITE}/shop` },
  { label: "Best sellers", href: `${SITE}/shop?sort=best-selling` },
  { label: "Your account", href: `${SITE}/account` },
];

export function orderLink(orderNo: string, token?: string) {
  const path = `/order/${encodeURIComponent(orderNo)}`;
  return token ? `${SITE}${path}?t=${token}` : `${SITE}${path}`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function paymentLabel(view: StoreOrderView) {
  const method = view.paymentMethod as PaymentMethod | null;
  return method ? PAYMENT_METHOD_LABEL[method] : "Card";
}

function shippingLabel(view: StoreOrderView) {
  return view.shippingMethod === "express"
    ? "Express shipping"
    : "Standard shipping";
}

function shell(input: {
  heading: string;
  intro: string;
  cta: { label: string; href: string };
  body: string;
  showNav?: boolean;
}) {
  const nav =
    (input.showNav ?? true)
      ? `<tr>
          <td class="nav" style="background:#f8f6f1;padding:12px 24px;text-align:center;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;">
            ${LINKS.map(
              (link) =>
                `<a href="${escapeHtml(link.href)}" style="color:#3b372f;text-decoration:none;padding:0 12px;">${escapeHtml(link.label)}</a>`
            ).join("")}
          </td>
        </tr>`
      : "";

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="color-scheme" content="light dark" />
    <meta name="supported-color-schemes" content="light dark" />
    <style>
      @media (prefers-color-scheme: dark) {
        body.page { background: #0c0f14 !important; color: #e8eaee !important; }
        .card { background: #12161d !important; border-color: #222834 !important; }
        .brand { color: #f5f7fa !important; }
        .nav { background: #12161d !important; }
        .nav a { color: #cfd6e2 !important; }
        .hero { background: #0a0d12 !important; }
        .hero-title { color: #f5f7fa !important; }
        .hero-copy { color: #a8b0bd !important; }
        .muted { color: #8b93a1 !important; }
        .rule { border-color: #222834 !important; }
        .item-border { border-bottom-color: #2c3340 !important; }
        .panel { background: #171c25 !important; }
        .strong { color: #f5f7fa !important; border-color: #2c3340 !important; }
        .text { color: #f5f7fa !important; }
        .eyebrow { color: #e8eaee !important; }
        .thumb { background: #1f2632 !important; color: #8b93a1 !important; }
        .thumb-img { border-color: #2c3340 !important; }
        .band { background: #12161d !important; }
        .band-inner { background: #16233d !important; }
        .band-copy { color: #8fb0ff !important; }
        .footer { background: #12161d !important; }
        .footer a { color: #cfd6e2 !important; }
        .cta { background: #5b8cff !important; color: #0a0d12 !important; }
      }
    </style>
  </head>
  <body class="page" style="margin:0;padding:24px 12px;background:#f5f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16140f;">
    <table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ee;border-collapse:collapse;">
      <tr>
        <td align="center" style="padding:8px 0;">
          <table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#fffdfa;border:1px solid #e5dfd2;border-radius:14px;overflow:hidden;border-collapse:separate;">
            <tr>
              <td align="center" style="padding:24px 24px 16px;">
                <img src="${escapeHtml(LOGO_URL)}" width="42" height="42" alt="${escapeHtml(BRAND)}" style="display:block;width:42px;height:42px;border:0;border-radius:11px;" />
              </td>
            </tr>
            ${nav}
            <tr>
              <td style="padding:0 20px 8px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td class="hero" align="center" style="background:#16140f;border-radius:10px;padding:34px 24px;">
                      <div style="width:46px;height:46px;line-height:46px;margin:0 auto 14px;border-radius:50%;border:1px solid #2c6bfa;color:#2c6bfa;font-size:20px;">&#10003;</div>
                      <h1 class="hero-title" style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:27px;font-weight:400;line-height:1.2;color:#fffdfa;">${escapeHtml(input.heading)}</h1>
                      <p class="hero-copy" style="margin:0 0 20px;font-size:12.5px;line-height:1.6;color:#b9b4a8;">${input.intro}</p>
                      <a href="${escapeHtml(input.cta.href)}" class="cta" style="display:inline-block;background:#2c6bfa;color:#ffffff;text-decoration:none;font-size:10.5px;letter-spacing:0.12em;text-transform:uppercase;padding:12px 22px;border-radius:999px;">${escapeHtml(input.cta.label)}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            ${input.body}
            <tr>
              <td class="band" style="padding:8px 20px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="band-inner" style="background:#e9efff;border-radius:10px;border-collapse:collapse;">
                  <tr>
                    <td align="center" style="padding:24px 16px;">
                      <p class="strong" style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#10327f;">30 days to return your purchase</p>
                      <p class="band-copy" style="margin:0;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#2c6bfa;">Email us · ${escapeHtml(SUPPORT_EMAIL)}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="footer" align="center" style="padding:26px 24px 28px;background:#f8f6f1;">
                <p style="margin:0 0 14px;">
                  <img src="${escapeHtml(LOGO_URL)}" width="32" height="32" alt="${escapeHtml(BRAND)}" style="display:inline-block;width:32px;height:32px;border:0;border-radius:9px;" />
                </p>
                <p style="margin:0 0 18px;">
                  ${LINKS.map(
                    (link) =>
                      `<a class="footer-link" href="${escapeHtml(link.href)}" style="color:#3b372f;text-decoration:none;font-size:11px;padding:0 10px;">${escapeHtml(link.label)}</a>`
                  ).join("")}
                </p>
                <p class="muted" style="margin:0 0 6px;font-size:10.5px;color:#6c665b;">Any questions? Contact us at <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#2c6bfa;text-decoration:none;">${escapeHtml(SUPPORT_EMAIL)}</a></p>
                <p class="muted" style="margin:0;font-size:10px;color:#948d80;">You received this email because you placed an order with us.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function thumbCell(item: StoreOrderView["items"][number]) {
  const src = item.imageSrcSet?.split(",")[0]?.split(" ")[0] ?? item.imageUrl;
  if (src)
    return `<img class="thumb-img" src="${escapeHtml(src)}" alt="${escapeHtml(item.name)}" width="46" height="46" style="display:block;width:46px;height:46px;object-fit:cover;border-radius:8px;border:1px solid #e5dfd2;" />`;
  return `<div class="thumb" style="width:46px;height:46px;border-radius:8px;background:#eeeae1;color:#948d80;font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:46px;text-align:center;">${escapeHtml(item.name.slice(0, 1).toUpperCase())}</div>`;
}

function totalsBlock(view: StoreOrderView) {
  const rows: Array<[string, string, boolean]> = [
    ["Subtotal", formatCents(view.subtotalCents), false],
  ];
  if (view.discountCents > 0)
    rows.push(["Discount", `−${formatCents(view.discountCents)}`, false]);
  rows.push([
    shippingLabel(view),
    view.shippingCents === 0 ? "Free" : formatCents(view.shippingCents),
    false,
  ]);
  if (view.taxCents > 0) rows.push(["Tax", formatCents(view.taxCents), false]);
  rows.push(["Total", formatCents(view.totalCents), true]);

  return rows
    .map(
      ([label, value, strong]) =>
        `<tr>
          <td class="${strong ? "strong rule" : "muted"}" style="padding:${strong ? "10px 0 0" : "3px 0"};text-align:right;font-size:${strong ? "12px" : "11.5px"};${strong ? "border-top:1px solid #e5dfd2;font-weight:600;color:#16140f;" : "color:#6c665b;"}">${escapeHtml(label)}</td>
          <td class="${strong ? "strong" : "muted"}" style="padding:${strong ? "10px 0 0 26px" : "3px 0 3px 26px"};text-align:right;font-size:${strong ? "12px" : "11.5px"};white-space:nowrap;${strong ? "border-top:1px solid #e5dfd2;font-weight:600;color:#16140f;" : "color:#6c665b;"}">${escapeHtml(value)}</td>
        </tr>`
    )
    .join("");
}

function summarySection(view: StoreOrderView) {
  const items = view.items
    .map((item, index) => {
      const last = index === view.items.length - 1;
      const rule = last ? "" : "border-bottom:1px dashed #e5dfd2;";
      const cellClass = last ? "" : ' class="item-border"';
      return `<tr>
          <td width="46"${cellClass} style="padding:12px 0;vertical-align:middle;${rule}">${thumbCell(item)}</td>
          <td class="text${last ? "" : " item-border"}" style="padding:12px 0 12px 14px;font-size:12.5px;color:#16140f;vertical-align:middle;${rule}">
            ${escapeHtml(item.name)} <span class="muted" style="color:#6c665b;">× ${item.qty}</span>
          </td>
          <td class="text${last ? "" : " item-border"}" style="padding:12px 0;text-align:right;font-size:12.5px;white-space:nowrap;color:#16140f;vertical-align:middle;${rule}">${escapeHtml(
            formatCents(item.unitPriceCents * item.qty)
          )}</td>
        </tr>`;
    })
    .join("");

  const meta = `Order ${view.orderNo}${view.invoiceNo ? ` · Invoice ${view.invoiceNo}` : ""}`;

  return `<tr>
          <td style="padding:26px 24px 8px;">
            <p class="eyebrow" style="margin:0 0 10px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#16140f;">Order summary</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              ${items}
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:10px;">
              <tr>
                <td class="rule" colspan="2" style="border-top:1px solid #e5dfd2;"></td>
              </tr>
              ${totalsBlock(view)}
            </table>
            <p class="muted" style="margin:12px 0 0;font-size:11px;color:#6c665b;">${escapeHtml(meta)}</p>
          </td>
        </tr>`;
}

function infoSection(view: StoreOrderView) {
  const address = view.shippingAddress
    ? [
        view.shippingAddress.line1,
        view.shippingAddress.line2,
        view.shippingAddress.city,
        `${view.shippingAddress.region} ${view.shippingAddress.postalCode}`,
        view.shippingAddress.country,
      ]
        .filter(Boolean)
        .join(", ")
    : "—";

  const cell = (label: string, value: string) =>
    `<td width="50%" style="padding:6px 12px 6px 0;vertical-align:top;">
      <p class="muted" style="margin:0 0 3px;font-size:9.5px;letter-spacing:0.1em;text-transform:uppercase;color:#948d80;">${escapeHtml(label)}</p>
      <p class="strong text" style="margin:0;font-size:12px;line-height:1.5;color:#16140f;">${escapeHtml(value)}</p>
    </td>`;

  return `<tr>
          <td style="padding:8px 24px 4px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="panel" style="background:#f8f6f1;border-radius:10px;border-collapse:collapse;">
              <tr>
                <td style="padding:18px 20px;">
                  <p class="eyebrow" style="margin:0 0 10px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#16140f;">Customer information</p>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                    <tr>
                      ${cell("Shipping address", address)}
                      ${cell("Billing address", "Same as shipping")}
                    </tr>
                    <tr>
                      ${cell("Shipping method", shippingLabel(view))}
                      ${cell("Payment method", paymentLabel(view))}
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>`;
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

export function orderPlacedMail(
  view: StoreOrderView,
  token: string
): MailContent {
  const intro =
    view.paymentMethod === "cod"
      ? "You will receive your shipping confirmation email once your order has been sent. Pay in cash when it arrives."
      : "You will receive your shipping confirmation email once your order has been sent.";
  return {
    subject: `Order ${view.orderNo} is confirmed`,
    html: shell({
      heading: "Your order is confirmed!",
      intro,
      cta: {
        label: "View your order details",
        href: orderLink(view.orderNo, token),
      },
      body: summarySection(view) + infoSection(view),
    }),
    text: `${intro}\n\n${orderText(view, token)}`,
  };
}

export function paymentReceiptMail(view: StoreOrderView): MailContent {
  const intro = `We received ${formatCents(view.totalCents)} via ${paymentLabel(view)}.${view.invoiceNo ? ` Invoice ${view.invoiceNo} is ready for your records.` : ""}`;
  return {
    subject: `Receipt for order ${view.orderNo}${view.invoiceNo ? ` · ${view.invoiceNo}` : ""}`,
    html: shell({
      heading: "Payment received!",
      intro,
      cta: { label: "View your order details", href: orderLink(view.orderNo) },
      body: summarySection(view) + infoSection(view),
    }),
    text: `${intro}\n\n${orderText(view)}`,
  };
}

export function orderShippedMail(view: StoreOrderView): MailContent {
  const intro = view.trackingNo
    ? `Your order is on its way${view.carrier ? ` with ${escapeHtml(view.carrier)}` : ""}. Tracking number <strong>${escapeHtml(view.trackingNo)}</strong>.`
    : `Your order is on its way${view.carrier ? ` with ${escapeHtml(view.carrier)}` : ""}.`;
  return {
    subject: `Order ${view.orderNo} has shipped`,
    html: shell({
      heading: "Your order has shipped!",
      intro,
      cta: { label: "Track your order", href: orderLink(view.orderNo) },
      body: summarySection(view) + infoSection(view),
    }),
    text: `Your order has shipped.\n${view.trackingNo ? `Tracking: ${view.trackingNo}\n` : ""}\n${orderText(view)}`,
  };
}

export function orderDeliveredMail(view: StoreOrderView): MailContent {
  const intro = "Your order was delivered. We would love to know how it went.";
  return {
    subject: `Order ${view.orderNo} was delivered`,
    html: shell({
      heading: "Delivered!",
      intro,
      cta: { label: "View your order details", href: orderLink(view.orderNo) },
      body: summarySection(view),
    }),
    text: `Your order was delivered.\n\n${orderText(view)}`,
  };
}

export function orderCancelledMail(view: StoreOrderView): MailContent {
  const intro = `We cancelled order ${view.orderNo}. Any payment already taken is refunded in full.`;
  return {
    subject: `Order ${view.orderNo} was cancelled`,
    html: shell({
      heading: "Your order was cancelled",
      intro,
      cta: { label: "View your order details", href: orderLink(view.orderNo) },
      body: summarySection(view),
    }),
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
    html: shell({
      heading: "Your refund has been issued",
      intro,
      cta: { label: "View your order details", href: orderLink(view.orderNo) },
      body: summarySection(view),
    }),
    text: `Refund issued: ${formatCents(amountCents)} on order ${view.orderNo}${full ? " (in full)" : ""}.\n\n${orderText(view)}`,
  };
}

export function passwordResetMail(name: string, url: string): MailContent {
  const intro = `Hello ${escapeHtml(name || "there")}, we received a request to reset your password. This link works once and expires in an hour.`;
  return {
    subject: "Reset your password",
    html: shell({
      heading: "Reset your password",
      intro,
      cta: { label: "Choose a new password", href: url },
      body: `<tr>
          <td align="center" style="padding:18px 24px 6px;">
            <p class="muted" style="margin:0;font-size:11.5px;line-height:1.6;color:#6c665b;">If you did not ask for this, you can ignore this email and your password stays as it is.</p>
          </td>
        </tr>`,
      showNav: false,
    }),
    text: `Reset your password: ${url}\n\nIf you did not ask for this, you can ignore this email.`,
  };
}
