import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { CouponCheck, StoreCatalog } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { ArrowRight, Bag, Check, Minus, Plus, Rotate, Shield, Sparkles, Truck, X } from "@/components/icons";
import { ProductArt } from "@/components/product-art";
import { ProductCard } from "@/components/product-card";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { FREE_SHIPPING_FROM_CENTS, readCoupon, shippingCentsFor, writeCoupon, type AppliedCoupon } from "@/lib/shopping";
import { cn } from "@/lib/cn";

const PERKS = [
  { icon: Truck, label: "Free shipping over ₹1,499" },
  { icon: Rotate, label: "30-day returns" },
  { icon: Shield, label: "Two-year warranty" },
];

export function CartPage() {
  const { lines, subtotalCents, setQty, remove, count } = useCart();
  const navigate = useNavigate();
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(() => readCoupon());
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [couponMessage, setCouponMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const shippingCents = coupon?.freeShipping ? 0 : shippingCentsFor("standard", subtotalCents);
  const discountCents = coupon?.discountCents ?? 0;
  const totalCents = Math.max(subtotalCents - discountCents, 0) + shippingCents;
  const remaining = Math.max(FREE_SHIPPING_FROM_CENTS - subtotalCents, 0);

  const { data: trending } = useQuery({
    queryKey: ["store", "catalog", "trending"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { sort: "best-selling", limit: 4 }),
    enabled: lines.length === 0,
  });

  const applyCoupon = async () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    setChecking(true);
    setCouponMessage(null);
    try {
      const result = await api.post<CouponCheck>("/api/store/coupons/validate", { code: trimmed, subtotalCents });
      if (!result.valid) {
        setCouponMessage({ tone: "error", text: result.message });
        setCoupon(null);
        writeCoupon(null);
        return;
      }
      const applied: AppliedCoupon = { code: result.code, discountCents: result.discountCents, freeShipping: result.freeShipping };
      setCoupon(applied);
      writeCoupon(applied);
      setCouponMessage({ tone: "ok", text: result.message });
      setCode("");
    } catch (error) {
      setCouponMessage({ tone: "error", text: error instanceof Error ? error.message : "That code couldn’t be checked" });
    } finally {
      setChecking(false);
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    writeCoupon(null);
    setCouponMessage(null);
  };

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-14">
        <div className="rounded-[28px] border border-line bg-surface px-6 py-16 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-paper-deep text-muted">
            <Bag className="size-6" />
          </span>
          <h1 className="display mt-5 text-[clamp(30px,3.6vw,40px)] leading-tight">Your bag is empty</h1>
          <p className="mx-auto mt-2 max-w-[400px] text-[13px] leading-relaxed text-muted">
            Nothing in here yet. Start with what people are buying this week, or browse the full catalogue.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[12.5px] font-medium text-paper transition-colors hover:bg-ink-soft">
              Browse the catalogue
              <ArrowRight className="size-4" />
            </Link>
            <Link to="/" className="inline-flex h-11 items-center rounded-full border border-line-strong px-5 text-[12.5px] font-medium text-ink transition-colors hover:bg-paper">
              Back to home
            </Link>
          </div>
        </div>

        {(trending?.products ?? []).length > 0 ? (
          <section className="mt-14">
            <div className="flex items-end justify-between">
              <h2 className="display text-[clamp(24px,3vw,32px)]">People are buying</h2>
              <Link to="/shop" className="text-[12.5px] font-medium text-ink-soft hover:text-ink">
                See all
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4">
              {(trending?.products ?? []).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Step 1 of 3</p>
          <h1 className="display mt-2 text-[clamp(34px,4.2vw,50px)] leading-[1.03]">Your bag</h1>
          <p className="mt-2 text-[13px] text-muted tabular">
            {count} {count === 1 ? "item" : "items"} · {formatCents(subtotalCents)} before shipping
          </p>
        </div>
        <Link to="/shop" className="text-[12.5px] font-medium text-ink-soft hover:text-ink">
          Keep shopping
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.45fr_0.85fr] lg:items-start">
        <div>
          <div className="rounded-[20px] border border-line bg-surface px-5 py-4">
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <Truck className="size-4 text-accent" />
              {remaining === 0 ? "Free shipping unlocked" : `${formatCents(remaining)} away from free shipping`}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500"
                style={{ width: `${Math.min(100, Math.round((subtotalCents / FREE_SHIPPING_FROM_CENTS) * 100))}%` }}
              />
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            {lines.map((line) => (
              <li key={line.id} className="flex gap-4 rounded-[20px] border border-line bg-surface p-3.5">
                <Link to={`/product/${line.slug}`} className="shrink-0">
                  <ProductArt
                    slug={line.category?.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")}
                    name={line.name}
                    className="size-[92px] rounded-[14px]"
                    showChip={false}
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">{line.category ?? "OpenCart"}</p>
                      <Link to={`/product/${line.slug}`} className="mt-1 block truncate text-[13.5px] font-medium hover:text-accent">
                        {line.name}
                      </Link>
                      <p className="mt-1 text-[11.5px] text-subtle tabular">{formatCents(line.priceCents)} each</p>
                      {line.stock <= 8 ? (
                        <p className="mt-1 text-[11px] text-gold tabular">Only {line.stock} left in stock</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(line.id)}
                      aria-label={`Remove ${line.name}`}
                      className="text-subtle transition-colors hover:text-danger"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-line">
                      <button
                        type="button"
                        onClick={() => setQty(line.id, line.qty - 1)}
                        className="grid size-8 place-items-center text-muted transition-colors hover:text-ink"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-7 text-center text-[12.5px] font-medium tabular">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(line.id, line.qty + 1)}
                        className="grid size-8 place-items-center text-muted transition-colors hover:text-ink"
                        aria-label="Increase quantity"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <p className="text-[14px] font-semibold tabular">{formatCents(line.priceCents * line.qty)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-[11.5px] text-muted">
            {PERKS.map((perk) => {
              const Icon = perk.icon;
              return (
                <span key={perk.label} className="inline-flex items-center gap-1.5">
                  <Icon className="size-3.5 text-subtle" />
                  {perk.label}
                </span>
              );
            })}
          </div>
        </div>

        <aside className="rounded-[22px] border border-line bg-surface p-5 lg:sticky lg:top-24">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-subtle">Order summary</p>

          <div className="mt-4">
            {coupon ? (
              <div className="flex items-center justify-between gap-3 rounded-[12px] border border-success/30 bg-[#eef7f1] px-3 py-2.5">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-success">
                  <Check className="size-3.5 shrink-0" />
                  <span className="truncate">{coupon.code} applied</span>
                </span>
                <button type="button" onClick={removeCoupon} className="text-[11px] text-success/80 hover:text-success">
                  Remove
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void applyCoupon();
                    }}
                    placeholder="Discount code"
                    aria-label="Discount code"
                    className="h-10 min-w-0 flex-1 rounded-full border border-line bg-paper px-4 text-[12px] uppercase tracking-[0.04em] outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-subtle focus:border-line-strong"
                  />
                  <button
                    type="button"
                    onClick={() => void applyCoupon()}
                    disabled={checking || !code.trim()}
                    className="inline-flex h-10 shrink-0 items-center rounded-full border border-line-strong px-4 text-[12px] font-medium transition-colors hover:bg-paper disabled:opacity-50"
                  >
                    {checking ? "Checking…" : "Apply"}
                  </button>
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-[10.5px] text-subtle">
                  <Sparkles className="size-3" /> Try SAVE20 or BULK25
                </p>
              </>
            )}
            {couponMessage ? (
              <p className={cn("mt-2 text-[11px]", couponMessage.tone === "ok" ? "text-success" : "text-danger")}>{couponMessage.text}</p>
            ) : null}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular">{formatCents(subtotalCents)}</dd>
            </div>
            {discountCents > 0 ? (
              <div className="flex justify-between text-success">
                <dt>Discount ({coupon?.code})</dt>
                <dd className="tabular">−{formatCents(discountCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-muted">Shipping</dt>
              <dd className="tabular">{shippingCents === 0 ? "Free" : formatCents(shippingCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-[15px] font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatCents(totalCents)}</dd>
            </div>
          </dl>
          <p className="mt-1 text-right text-[10.5px] text-subtle">Inclusive of all taxes</p>

          <button
            type="button"
            onClick={() => navigate("/checkout")}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[13.5px] font-medium text-white shadow-[0_14px_30px_-16px_rgba(44,107,250,0.9)] transition-colors hover:bg-accent-hover"
          >
            Continue to checkout
            <ArrowRight className="size-4" />
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-subtle">
            <Shield className="size-3" />
            Secure checkout · demo payment gateway
          </p>
        </aside>
      </div>
    </div>
  );
}
