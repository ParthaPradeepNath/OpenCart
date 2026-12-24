import type { StoreOrderView } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";

import { toast } from "@/lib/toast";
import { api } from "@/services/api-client";
import { useCart } from "@/stores/cart-store";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function AccountOrderDetail({ orderNo }: { orderNo: string }) {
  const { add, openBag } = useCart();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["store", "order", orderNo],
    queryFn: () =>
      api.get<StoreOrderView>(
        `/api/store/orders/${encodeURIComponent(orderNo)}`
      ),
    retry: false,
  });

  if (isLoading)
    return (
      <p className="text-subtle mt-3 text-[12.5px]">Loading order details…</p>
    );

  if (isError || !data)
    return (
      <p className="text-subtle mt-3 text-[12.5px]">
        Couldn’t load this order. Open it from the order page instead.
      </p>
    );

  const available = data.items.filter(
    (item) => item.productId && item.stock > 0
  );

  const buyAgain = () => {
    for (const item of available) {
      add(
        {
          id: item.productId!,
          slug: item.slug ?? "",
          name: item.name,
          priceCents: item.unitPriceCents,
          category: null,
          stock: item.stock,
          imageUrl: item.imageUrl,
          imageSrcSet: item.imageSrcSet,
        },
        Math.min(item.qty, item.stock)
      );
    }
    openBag();
    toast.success(
      available.length === data.items.length
        ? "Items added to your bag"
        : "Available items added to your bag"
    );
  };

  return (
    <div className="border-line bg-paper mt-3 rounded-[16px] border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-subtle text-[11px] font-semibold tracking-[0.14em] uppercase">
          Order details
        </p>
        <p className="text-subtle text-[11.5px]">
          Placed {formatDate(data.createdAt)}
        </p>
      </div>

      <ul className="divide-line mt-3 divide-y">
        {data.items.map((item) => (
          <li
            key={`${item.sku}-${item.qty}`}
            className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{item.name}</p>
              <p className="text-subtle text-[11px]">
                {item.sku} · Qty {item.qty}
                {item.stock === 0 ? " · sold out" : ""}
              </p>
            </div>
            <p className="tabular shrink-0 font-medium">
              {formatCents(item.unitPriceCents * item.qty)}
            </p>
          </li>
        ))}
      </ul>

      <div className="border-line mt-3 grid gap-1.5 border-t pt-3 text-[12px]">
        <div className="flex justify-between">
          <span className="text-subtle">Subtotal</span>
          <span className="tabular">{formatCents(data.subtotalCents)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-subtle">Shipping</span>
          <span className="tabular">
            {data.shippingCents === 0
              ? "Free"
              : formatCents(data.shippingCents)}
          </span>
        </div>
        {data.taxCents > 0 ? (
          <div className="flex justify-between">
            <span className="text-subtle">Tax</span>
            <span className="tabular">{formatCents(data.taxCents)}</span>
          </div>
        ) : null}
        {data.discountCents > 0 ? (
          <div className="flex justify-between">
            <span className="text-subtle">Discount</span>
            <span className="tabular text-success">
              −{formatCents(data.discountCents)}
            </span>
          </div>
        ) : null}
        <div className="flex justify-between text-[13px] font-semibold">
          <span>Total</span>
          <span className="tabular">{formatCents(data.totalCents)}</span>
        </div>
      </div>

      {data.shippingAddress ? (
        <div className="border-line mt-3 border-t pt-3">
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.14em] uppercase">
            Delivering to
          </p>
          <p className="text-muted mt-1 text-[12px] leading-relaxed">
            {[
              data.shippingAddress.line1,
              data.shippingAddress.line2,
              data.shippingAddress.city,
              data.shippingAddress.region,
              data.shippingAddress.postalCode,
              data.shippingAddress.country,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      ) : null}

      {data.trackingNo ? (
        <p className="text-subtle mt-2 text-[11.5px]">
          {data.carrier ?? "Courier"} · tracking {data.trackingNo}
        </p>
      ) : null}

      <button
        type="button"
        onClick={buyAgain}
        disabled={available.length === 0}
        className="btn-secondary text-ink mt-3 inline-flex h-9 items-center rounded-full px-4 text-[12px] font-medium disabled:opacity-50"
      >
        {available.length === 0 ? "Nothing left to reorder" : "Buy again"}
      </button>
    </div>
  );
}
