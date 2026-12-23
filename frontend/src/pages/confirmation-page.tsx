import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";

import type { StoreOrderView } from "@opencart/shared";
import { formatCents, PAYMENT_METHOD_LABEL } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";

import { BrandMark } from "@/components/common/brand";
import {
  Check,
  Clock,
  MapPin,
  Package,
  Printer,
  Receipt,
  Truck,
} from "@/components/common/icons";
import { useSeo } from "@/hooks/use-seo";
import { api } from "@/services/api-client";
import { cn } from "@/utils/cn";

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ConfirmationPage() {
  const { orderNo: pathOrderNo } = useParams();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const token = params.get("t") ?? undefined;
  const orderNo = (pathOrderNo ?? hash.replace(/^#/, ""))
    .replace(/^#/, "")
    .trim();

  useSeo({
    title: orderNo ? `Order #${orderNo}` : "Order confirmation",
    path: `/order/${orderNo}`,
    noindex: true,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["store", "order", orderNo, token],
    queryFn: () =>
      api.get<StoreOrderView>(
        `/api/store/orders/${encodeURIComponent(orderNo)}`,
        { t: token }
      ),
    enabled: Boolean(orderNo),
    retry: false,
  });

  if (!orderNo) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">No order selected</h1>
        <p className="text-muted mx-auto mt-2 max-w-[400px] text-[13px] leading-relaxed">
          Open the invoice from your order confirmation, or from the orders list
          in your account.
        </p>
        <Link
          to="/account"
          className="btn-primary mt-6 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
        >
          Go to your orders
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[880px] px-5 py-16">
        <div className="animate-pulse space-y-4">
          <div className="bg-paper-deep h-8 w-40 rounded" />
          <div className="bg-paper-deep h-[520px] rounded-[26px]" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">We couldn’t open that order</h1>
        <p className="text-muted mx-auto mt-2 max-w-[420px] text-[13px] leading-relaxed">
          Invoices are private to the buyer and the store team. Sign in with the
          email you ordered with, or open the link from your confirmation.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/login"
            className="btn-primary inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
          >
            Sign in
          </Link>
          <Link
            to="/shop"
            className="btn-secondary text-ink inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
          >
            Back to the shop
          </Link>
        </div>
      </div>
    );
  }

  const paid = data.paymentStatus === "paid";
  const cod = data.paymentMethod === "cod";
  const issued = data.invoiceIssuedAt ?? data.createdAt;
  const invoiceNo = data.invoiceNo ?? data.orderNo.replace(/^#/, "INV-");
  const taxIncluded = data.taxCents === 0;
  const address = data.shippingAddress;

  const timeline = [
    {
      label: "Order placed",
      caption: formatDate(data.createdAt),
      done: true,
      icon: Receipt,
    },
    {
      label: cod ? "Confirmed · pay on delivery" : "Payment received",
      caption: cod
        ? "Collect at the door"
        : (formatDate(data.paidAt) ?? "Confirmed"),
      done: paid || cod,
      icon: Check,
    },
    {
      label: "Shipped",
      caption:
        formatDate(data.shippedAt) ??
        (data.trackingNo
          ? `Tracking ${data.trackingNo}`
          : "Usually within a day"),
      done: Boolean(data.shippedAt),
      icon: Truck,
    },
    {
      label: "Delivered",
      caption: formatDate(data.deliveredAt) ?? "We’ll email when it lands",
      done: Boolean(data.deliveredAt),
      icon: Package,
    },
  ];

  return (
    <div className="mx-auto max-w-[880px] px-5 pt-10 pb-24">
      <div className="text-ink-soft mb-4 flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <Link
          to="/account"
          className="hover:text-ink inline-flex items-center gap-1.5 font-medium transition-colors"
        >
          <Clock className="size-3.5" /> All orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-secondary text-ink inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-medium print:hidden"
        >
          <Printer className="size-3.5" /> Print invoice
        </button>
      </div>

      <article className="border-line bg-surface shadow-soft print-slip overflow-hidden rounded-[26px] border">
        <header className="border-line-strong flex flex-wrap items-start justify-between gap-6 border-b border-dashed px-6 py-6 sm:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark size={36} />
            <div>
              <p className="display text-[19px] leading-none tracking-[-0.02em]">
                OpenCart
              </p>
              <p className="text-subtle mt-1 text-[11.5px]">
                hello@opencart.dev · opencart.dev
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <h1 className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
              Invoice
            </h1>
            <p className="tabular mt-1 text-[17px] font-semibold tracking-[-0.02em]">
              {invoiceNo}
            </p>
            <p className="text-subtle mt-1 text-[11.5px]">
              Order <span className="tabular">{data.orderNo}</span> · Issued{" "}
              {formatDate(issued)}
            </p>
          </div>
        </header>

        <div className="px-6 pt-6 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium",
                paid
                  ? "bg-success/12 text-success"
                  : cod
                    ? "bg-paper-deep text-ink-soft"
                    : "bg-gold/12 text-gold"
              )}
            >
              <Check className="size-3.5" />
              {paid
                ? "Paid in full"
                : cod
                  ? "Pay on delivery"
                  : "Payment pending"}
            </span>
            {data.paymentMethod ? (
              <span className="border-line text-ink-soft rounded-full border px-3 py-1.5 text-[11px]">
                {PAYMENT_METHOD_LABEL[data.paymentMethod]}
              </span>
            ) : null}
            <span className="bg-paper-deep text-ink-soft rounded-full px-3 py-1.5 text-[11px] capitalize">
              {data.shippingMethod === "express"
                ? "Express delivery"
                : "Standard delivery"}
            </span>
          </div>

          <div className="mt-7 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
                Billed to
              </p>
              <p className="mt-1.5 text-[13px] font-medium">
                {data.customerName ?? "Guest"}
              </p>
              <p className="text-subtle text-[12px]">
                {data.customerEmail ?? "No email on file"}
              </p>
            </div>
            <div>
              <p className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
                Delivering to
              </p>
              {address ? (
                <p className="text-muted mt-1.5 text-[12px] leading-relaxed">
                  {address.line1}
                  {address.line2 ? `, ${address.line2}` : ""}
                  <br />
                  {address.city}, {address.region} {address.postalCode}
                  <br />
                  {address.country}
                </p>
              ) : (
                <p className="text-subtle mt-1.5 text-[12px]">
                  {data.customerName ?? "No address on file"}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-7 overflow-x-auto px-6 sm:px-8">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-line border-b">
                {["Item", "Qty", "Unit", "Amount"].map((label, index) => (
                  <th
                    key={label}
                    className={cn(
                      "text-subtle pb-2.5 text-[10.5px] font-semibold tracking-[0.08em] uppercase",
                      index === 0 ? "pr-4" : "pl-4 text-right"
                    )}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr
                  key={`${item.sku}-${item.name}`}
                  className="border-line border-b last:border-0"
                >
                  <td className="py-3.5 pr-4">
                    <p className="text-[12.5px] font-medium">{item.name}</p>
                    <p className="text-subtle tabular mt-0.5 text-[11px]">
                      {item.sku}
                    </p>
                  </td>
                  <td className="tabular py-3.5 pl-4 text-right text-[12.5px]">
                    {item.qty}
                  </td>
                  <td className="text-muted tabular py-3.5 pl-4 text-right text-[12.5px]">
                    {formatCents(item.unitPriceCents)}
                  </td>
                  <td className="tabular py-3.5 pl-4 text-right text-[12.5px] font-medium">
                    {formatCents(item.unitPriceCents * item.qty)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex justify-end px-6 sm:px-8">
          <dl className="w-full max-w-[300px] space-y-2 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular">{formatCents(data.subtotalCents)}</dd>
            </div>
            {data.discountCents > 0 ? (
              <div className="text-success flex justify-between">
                <dt>Discount</dt>
                <dd className="tabular">−{formatCents(data.discountCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-muted">
                {data.shippingMethod === "express"
                  ? "Express shipping"
                  : "Shipping"}
              </dt>
              <dd className="tabular">
                {data.shippingCents === 0
                  ? "Free"
                  : formatCents(data.shippingCents)}
              </dd>
            </div>
            {data.taxCents > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted">Tax</dt>
                <dd className="tabular">{formatCents(data.taxCents)}</dd>
              </div>
            ) : null}
            <div className="border-line flex justify-between border-t pt-2.5 text-[15px] font-semibold">
              <dt>{cod ? "Due on delivery" : paid ? "Total paid" : "Total"}</dt>
              <dd className="tabular">{formatCents(data.totalCents)}</dd>
            </div>
            {taxIncluded ? (
              <p className="text-subtle text-right text-[10.5px]">
                Inclusive of all taxes
              </p>
            ) : null}
          </dl>
        </div>

        <div className="border-line-strong mt-7 border-t border-dashed px-6 py-5 sm:px-8">
          <ol className="grid gap-4 sm:grid-cols-4">
            {timeline.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.label} className="relative flex gap-3 sm:block">
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full",
                      step.done
                        ? "bg-success/12 text-success"
                        : "bg-paper-deep text-subtle"
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="mt-0.5 block text-[11.5px] font-medium sm:mt-2">
                      {step.label}
                    </span>
                    <span className="text-subtle mt-0.5 block text-[10.5px] leading-relaxed">
                      {step.caption}
                    </span>
                  </span>
                  {index < timeline.length - 1 ? (
                    <span className="bg-line absolute top-9 left-[15px] h-[calc(100%-4px)] w-px sm:top-[15px] sm:left-8 sm:h-px sm:w-[calc(100%-20px)]" />
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>

        <footer className="border-line text-subtle flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4 text-[11px] sm:px-8">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5" /> Sold by OpenCart Store · Bengaluru,
            India
          </span>
          <span>
            {data.paidAt
              ? `Paid ${formatDate(data.paidAt)} · ${formatTime(data.paidAt)}`
              : "Awaiting payment"}
          </span>
        </footer>
      </article>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 print:hidden">
        <Link
          to="/shop"
          className="btn-primary inline-flex h-11 items-center rounded-full px-6 text-[12.5px] font-medium"
        >
          Keep browsing
        </Link>
        <Link
          to="/account"
          className="btn-secondary text-ink inline-flex h-11 items-center rounded-full px-6 text-[12.5px] font-medium"
        >
          View all orders
        </Link>
      </div>
    </div>
  );
}
