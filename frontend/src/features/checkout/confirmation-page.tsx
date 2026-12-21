import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { StoreOrderView } from "@opencart/shared";
import { PAYMENT_METHOD_LABEL, formatCents } from "@opencart/shared";
import { ArrowRight, Check, Clock, MapPin, Package, Receipt, Truck } from "@/components/icons";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function ConfirmationPage() {
  const { orderNo = "" } = useParams();
  const [params] = useSearchParams();
  const token = params.get("t") ?? undefined;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["store", "order", orderNo, token],
    queryFn: () => api.get<StoreOrderView>(`/api/store/orders/${encodeURIComponent(orderNo)}`, { t: token }),
    enabled: Boolean(orderNo),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[760px] px-5 py-24">
        <div className="animate-pulse space-y-4">
          <div className="mx-auto size-14 rounded-full bg-paper-deep" />
          <div className="mx-auto h-8 w-2/3 rounded bg-paper-deep" />
          <div className="h-40 rounded-[24px] bg-paper-deep" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">We couldn’t open that order</h1>
        <p className="mx-auto mt-2 max-w-[400px] text-[13px] leading-relaxed text-muted">
          Order links carry a private token. If you typed the URL by hand, open the link from your confirmation
          instead — or sign in with the email you ordered with.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to="/shop" className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper">
            Back to the shop
          </Link>
          <Link to="/login" className="inline-flex h-10 items-center rounded-full border border-line-strong px-5 text-[12.5px] font-medium text-ink">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const paid = data.paymentStatus === "paid";
  const cod = data.paymentMethod === "cod";

  const timeline = [
    { label: "Order placed", caption: formatDate(data.createdAt), done: true, icon: Receipt },
    {
      label: cod ? "Cash on delivery confirmed" : "Payment received",
      caption: cod ? "Collect at the door" : formatDate(data.paidAt) ?? "Confirmed",
      done: paid || cod,
      icon: Check,
    },
    { label: "Shipped", caption: formatDate(data.shippedAt) ?? (data.trackingNo ? `Tracking ${data.trackingNo}` : "Usually within a day"), done: Boolean(data.shippedAt), icon: Truck },
    { label: "Delivered", caption: formatDate(data.deliveredAt) ?? "We’ll email when it lands", done: Boolean(data.deliveredAt), icon: Package },
  ];

  return (
    <div className="mx-auto max-w-[780px] px-5 pb-24 pt-14">
      <div className="animate-rise text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-success text-white shadow-[0_18px_36px_-18px_rgba(24,122,75,0.8)]">
          <Check className="size-7" />
        </span>
        <p className="mt-5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">
          {paid ? "Payment confirmed" : cod ? "Order confirmed · pay on delivery" : "Order confirmed"}
        </p>
        <h1 className="display mt-2 text-[clamp(34px,4.4vw,50px)] leading-tight">Thank you, {data.customerName?.split(" ")[0] ?? "friend"}.</h1>
        <p className="mx-auto mt-3 max-w-[470px] text-[13.5px] leading-relaxed text-muted">
          Order <span className="font-medium text-ink tabular">{data.orderNo}</span> is confirmed
          {paid ? ` and ${formatCents(data.totalCents)} is paid` : ""}. Keep this page — it is your receipt in this build.
        </p>
      </div>

      <div className="mt-9 rounded-[24px] border border-line bg-surface p-6 shadow-soft">
        <ol className="grid gap-4 sm:grid-cols-4">
          {timeline.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.label} className="relative flex gap-3 sm:block">
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full",
                    step.done ? "bg-success/12 text-success" : "bg-paper-deep text-subtle",
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="mt-1 block text-[12px] font-medium sm:mt-2.5">{step.label}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-relaxed text-subtle">{step.caption}</span>
                </span>
                {index < timeline.length - 1 ? (
                  <span className="absolute left-[17px] top-10 h-[calc(100%-6px)] w-px bg-line sm:left-9 sm:top-[18px] sm:h-px sm:w-[calc(100%-24px)]" />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-5 rounded-[24px] border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.14em] text-subtle">Order</p>
            <p className="mt-1 text-[17px] font-medium tabular">{data.orderNo}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data.paymentMethod ? (
              <span className="rounded-full bg-paper-deep px-3 py-1.5 text-[11px] font-medium text-ink-soft">
                {PAYMENT_METHOD_LABEL[data.paymentMethod]}
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium",
                paid ? "bg-[#e9f5ee] text-success" : "bg-paper-deep text-ink-soft",
              )}
            >
              <Truck className="size-3.5" />
              {paid ? "Awaiting dispatch" : cod ? "Pay on delivery" : "Payment pending"}
            </span>
          </div>
        </div>

        <ul className="mt-6 space-y-3 border-t border-line pt-5">
          {data.items.map((item) => (
            <li key={`${item.sku}-${item.name}`} className="flex items-center justify-between gap-4 text-[13px]">
              <span className="min-w-0 truncate text-ink-soft">
                {item.name} <span className="text-subtle tabular">× {item.qty}</span>
              </span>
              <span className="shrink-0 font-medium tabular">{formatCents(item.unitPriceCents * item.qty)}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[12.5px]">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular">{formatCents(data.subtotalCents)}</dd>
          </div>
          {data.discountCents > 0 ? (
            <div className="flex justify-between text-success">
              <dt>Discount</dt>
              <dd className="tabular">−{formatCents(data.discountCents)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">{data.shippingMethod === "express" ? "Express shipping" : "Shipping"}</dt>
            <dd className="tabular">{data.shippingCents === 0 ? "Free" : formatCents(data.shippingCents)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-[15px] font-semibold">
            <dt>{cod ? "Due on delivery" : "Total paid"}</dt>
            <dd className="tabular">{formatCents(data.totalCents)}</dd>
          </div>
        </dl>

        {data.shippingAddress ? (
          <div className="mt-5 flex gap-3 rounded-[14px] bg-paper px-4 py-3.5 text-[12px] leading-relaxed text-muted">
            <MapPin className="mt-0.5 size-4 shrink-0 text-subtle" />
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-subtle">Delivering to</p>
              <p className="mt-1.5 text-ink-soft">
                {data.customerName}
                <br />
                {data.shippingAddress.line1}
                {data.shippingAddress.line2 ? `, ${data.shippingAddress.line2}` : ""}
                <br />
                {data.shippingAddress.city}, {data.shippingAddress.region} {data.shippingAddress.postalCode}
                <br />
                {data.shippingAddress.country}
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-5 flex items-start gap-2 rounded-[12px] border border-dashed border-line-strong px-4 py-3 text-[11.5px] leading-relaxed text-muted">
          <Receipt className="mt-0.5 size-4 shrink-0 text-subtle" />
          <span>
            Receipt email is mocked in this build — nothing was sent to {data.customerEmail ?? "your inbox"}. Bookmark
            this page or sign in with the same email to find the order again.
          </span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[12.5px] font-medium text-paper transition-colors hover:bg-ink-soft">
          Keep browsing
          <ArrowRight className="size-4" />
        </Link>
        <Link to="/" className="inline-flex h-11 items-center rounded-full border border-line-strong px-6 text-[12.5px] font-medium text-ink transition-colors hover:bg-surface">
          Back to home
        </Link>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-subtle">
        <Clock className="size-3" />
        Questions? The seller sees this order in the dashboard the moment it was placed.
      </p>
    </div>
  );
}
