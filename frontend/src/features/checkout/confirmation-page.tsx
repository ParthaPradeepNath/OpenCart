import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { formatCents } from "@opencart/shared";
import { ArrowRight, Check, Truck } from "@/components/icons";
import { api } from "@/lib/api";

type OrderView = {
  orderNo: string;
  createdAt: string;
  status: string;
  totalCents: number;
  subtotalCents: number;
  shippingCents: number;
  customerName: string | null;
  shippingAddress: { line1: string; line2?: string; city: string; region: string; postalCode: string; country: string } | null;
  items: { name: string; qty: number; unitPriceCents: number }[];
};

export function ConfirmationPage() {
  const { orderNo = "" } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["store", "order", orderNo],
    queryFn: () => api.get<OrderView>(`/api/store/orders/${encodeURIComponent(orderNo)}`),
    enabled: Boolean(orderNo),
  });

  if (isLoading) {
    return <div className="mx-auto max-w-[720px] px-5 py-24 text-center text-[13px] text-muted">Fetching your order…</div>;
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">We couldn’t find that order</h1>
        <p className="mt-2 text-[13px] text-muted">Double-check the link from your confirmation email.</p>
        <Link to="/shop" className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper">
          Back to the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[760px] px-5 pb-24 pt-16">
      <div className="animate-rise text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-success text-white shadow-[0_18px_36px_-18px_rgba(24,122,75,0.8)]">
          <Check className="size-7" />
        </span>
        <p className="mt-5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Order confirmed</p>
        <h1 className="display mt-2 text-[clamp(36px,4.6vw,52px)] leading-tight">Thank you, {data.customerName?.split(" ")[0] ?? "friend"}.</h1>
        <p className="mx-auto mt-3 max-w-[440px] text-[13.5px] leading-relaxed text-muted">
          Your order <span className="font-medium text-ink tabular">{data.orderNo}</span> is in. We’ll email a receipt now and another note when it ships — usually within a day.
        </p>
      </div>

      <div className="mt-10 rounded-[24px] border border-line bg-surface p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-subtle">Order</p>
            <p className="mt-1 text-[17px] font-medium tabular">{data.orderNo}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9f5ee] px-3 py-1.5 text-[11px] font-medium text-success">
            <Truck className="size-3.5" />
            Awaiting dispatch
          </span>
        </div>

        <ul className="mt-6 space-y-3 border-t border-line pt-5">
          {data.items.map((item) => (
            <li key={`${item.name}-${item.qty}`} className="flex items-center justify-between gap-4 text-[13px]">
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
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="tabular">{data.shippingCents === 0 ? "Free" : formatCents(data.shippingCents)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-[14px] font-semibold">
            <dt>Total paid at dispatch</dt>
            <dd className="tabular">{formatCents(data.totalCents)}</dd>
          </div>
        </dl>

        {data.shippingAddress ? (
          <div className="mt-5 rounded-[14px] bg-paper px-4 py-3 text-[12px] leading-relaxed text-muted">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-subtle">Delivering to</p>
            <p className="mt-1.5 text-ink-soft">
              {data.shippingAddress.line1}
              {data.shippingAddress.line2 ? `, ${data.shippingAddress.line2}` : ""}
              <br />
              {data.shippingAddress.city}, {data.shippingAddress.region} {data.shippingAddress.postalCode}
              <br />
              {data.shippingAddress.country}
            </p>
          </div>
        ) : null}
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
    </div>
  );
}
