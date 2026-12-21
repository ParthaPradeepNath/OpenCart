import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { CheckoutResult, PaymentMethod, StoreCatalog } from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Banknote,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Package,
  Receipt,
  Shield,
  Sparkles,
  Truck,
  X,
} from "@/components/icons";
import { ProductArt } from "@/components/product-art";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useSession } from "@/lib/session";
import {
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_FROM_CENTS,
  deliveryWindow,
  readCoupon,
  shippingCentsFor,
  writeCoupon,
  type ShippingChoice,
} from "@/lib/shopping";
import { cn } from "@/lib/cn";

type Form = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  giftNote: string;
};

const STEPS = [
  { id: 1, label: "Contact" },
  { id: 2, label: "Delivery" },
  { id: 3, label: "Payment" },
] as const;

const PAYMENT_OPTIONS: { id: PaymentMethod; title: string; copy: string; icon: typeof CreditCard }[] = [
  { id: "upi", title: "UPI", copy: "Pay by any UPI app. Simulated in this build.", icon: Sparkles },
  { id: "card", title: "Card", copy: "Credit or debit. No card details are collected here.", icon: CreditCard },
  { id: "cod", title: "Cash on delivery", copy: "Pay at the door. Stock is reserved the moment you order.", icon: Banknote },
];

export function CheckoutPage() {
  const { lines, subtotalCents, clear, count } = useCart();
  const { data: user } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const coupon = useMemo(() => readCoupon(), []);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<Form>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    region: "",
    postalCode: "",
    giftNote: "",
  });
  const [shippingMethod, setShippingMethod] = useState<ShippingChoice>("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());

  const { data: suggestions } = useQuery({
    queryKey: ["store", "catalog", "checkout-addons"],
    queryFn: () => api.get<StoreCatalog>("/api/store/catalog", { sort: "best-selling", limit: 3 }),
    enabled: lines.length > 0,
  });

  const shippingCents = coupon?.freeShipping && shippingMethod === "standard" ? 0 : shippingCentsFor(shippingMethod, subtotalCents);
  const discountCents = coupon?.discountCents ?? 0;
  const totalCents = Math.max(subtotalCents - discountCents, 0) + shippingCents;
  const delivery = deliveryWindow(form.postalCode, shippingMethod);

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        <h1 className="display text-[34px]">Nothing to check out yet</h1>
        <p className="mt-2 text-[13px] text-muted">Add something to your bag and we’ll bring you right back here.</p>
        <Link to="/shop" className="mt-6 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[12.5px] font-medium text-paper">
          Browse the catalogue
        </Link>
      </div>
    );
  }

  const set = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const stepOneValid = form.name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim());
  const stepTwoValid =
    form.line1.trim().length >= 4 &&
    form.city.trim().length >= 2 &&
    form.region.trim().length >= 2 &&
    /^\d{4,6}$/.test(form.postalCode.trim());

  const goNext = () => {
    setError(null);
    if (step === 1 && !stepOneValid) {
      setError("Add your name and a valid email so we can send the receipt.");
      return;
    }
    if (step === 2 && !stepTwoValid) {
      setError("Add a complete delivery address — street, city, state and a 6-digit PIN.");
      return;
    }
    setStep((current) => (current === 3 ? 3 : ((current + 1) as 1 | 2 | 3)));
  };

  const placeOrder = async () => {
    setError(null);
    setPlacing(true);
    try {
      const result = await api.post<CheckoutResult>("/api/store/orders", {
        customer: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined },
        address: {
          line1: form.line1.trim(),
          line2: form.line2.trim() || undefined,
          city: form.city.trim(),
          region: form.region.trim(),
          postalCode: form.postalCode.trim(),
          country: "India",
        },
        items: lines.map((line) => ({ productId: line.id, qty: line.qty })),
        shippingMethod,
        paymentMethod,
        discountCode: coupon?.code,
        giftNote: form.giftNote.trim() || undefined,
        idempotencyKey: idempotencyKey.current,
      });

      await new Promise((resolve) => window.setTimeout(resolve, 850));
      await api.post(`/api/store/orders/${encodeURIComponent(result.orderNo)}/pay`, {
        method: paymentMethod,
        token: result.token,
      });

      clear();
      writeCoupon(null);
      await queryClient.invalidateQueries({ queryKey: ["store", "catalog"] });
      navigate(`/order/${encodeURIComponent(result.orderNo)}?t=${result.token}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The order didn’t go through. Nothing was charged.");
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-subtle">Secure checkout</p>
          <h1 className="display mt-2 text-[clamp(32px,4vw,46px)] leading-[1.03]">Almost yours</h1>
        </div>
        <Link to="/cart" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-soft hover:text-ink">
          <ArrowLeft className="size-3.5" />
          Back to bag
        </Link>
      </div>

      <ol className="mt-7 flex items-center gap-2 text-[11.5px] sm:gap-3">
        {STEPS.map((item, index) => {
          const done = step > item.id;
          const current = step === item.id;
          return (
            <li key={item.id} className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  if (item.id < step) setStep(item.id as 1 | 2 | 3);
                }}
                disabled={item.id > step}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors",
                  current
                    ? "border-ink bg-ink text-paper"
                    : done
                      ? "border-line text-ink-soft hover:border-line-strong"
                      : "border-line text-subtle",
                )}
              >
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full text-[9.5px] font-semibold tabular",
                    current ? "bg-paper text-ink" : done ? "bg-success text-white" : "bg-paper-deep text-subtle",
                  )}
                >
                  {done ? <Check className="size-2.5" /> : item.id}
                </span>
                {item.label}
              </button>
              {index < STEPS.length - 1 ? <ChevronRight className="size-3 text-subtle" /> : null}
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_0.8fr] lg:items-start">
        <div className="rounded-[22px] border border-line bg-surface p-5 sm:p-7">
          {step === 1 ? (
            <div className="animate-rise">
              <h2 className="text-[17px] font-medium">Who is this order for?</h2>
              <p className="mt-1 text-[12.5px] text-muted">
                We send the receipt and tracking here. No account needed.{" "}
                {user ? null : (
                  <Link to="/login?next=/checkout" className="font-medium text-accent hover:underline">
                    Sign in
                  </Link>
                )}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Full name</span>
                  <input
                    value={form.name}
                    onChange={set("name")}
                    autoComplete="name"
                    placeholder="Asha Menon"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label>
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Email</span>
                  <input
                    value={form.email}
                    onChange={set("email")}
                    type="email"
                    autoComplete="email"
                    placeholder="you@email.com"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label>
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Phone (optional)</span>
                  <input
                    value={form.phone}
                    onChange={set("phone")}
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98400 00000"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-[12px] bg-paper px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
                <Receipt className="mt-0.5 size-4 shrink-0 text-subtle" />
                The receipt is mocked in this build — no email is sent yet. Your order number appears on the
                confirmation page, which is your proof of purchase.
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="animate-rise">
              <h2 className="text-[17px] font-medium">Where should it go?</h2>
              <p className="mt-1 text-[12.5px] text-muted">We deliver across India. The PIN code sets the estimate.</p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Address</span>
                  <input
                    value={form.line1}
                    onChange={set("line1")}
                    autoComplete="address-line1"
                    placeholder="Flat, house no., street"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Landmark (optional)</span>
                  <input
                    value={form.line2}
                    onChange={set("line2")}
                    autoComplete="address-line2"
                    placeholder="Area, colony"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label>
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">City</span>
                  <input
                    value={form.city}
                    onChange={set("city")}
                    autoComplete="address-level2"
                    placeholder="Bengaluru"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label>
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">State</span>
                  <input
                    value={form.region}
                    onChange={set("region")}
                    autoComplete="address-level1"
                    placeholder="Karnataka"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label>
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">PIN code</span>
                  <input
                    value={form.postalCode}
                    onChange={set("postalCode")}
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder="560001"
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper px-3.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
                <label>
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Country</span>
                  <input
                    value="India"
                    readOnly
                    className="mt-1.5 h-11 w-full rounded-[12px] border border-line bg-paper-deep px-3.5 text-[13px] text-muted outline-none"
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Gift note (optional)</span>
                  <textarea
                    value={form.giftNote}
                    onChange={set("giftNote")}
                    rows={2}
                    placeholder="Printed on the packing slip, no prices shown."
                    className="mt-1.5 w-full resize-none rounded-[12px] border border-line bg-paper px-3.5 py-2.5 text-[13px] outline-none transition-colors focus:border-ink"
                  />
                </label>
              </div>

              <div className="mt-6">
                <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">Delivery speed</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: "standard" as const,
                        title: "Standard",
                        copy: deliveryWindow(form.postalCode, "standard").label,
                        price: subtotalCents >= FREE_SHIPPING_FROM_CENTS ? "Free" : formatCents(FLAT_SHIPPING_CENTS),
                      },
                      { id: "express" as const, title: "Express", copy: deliveryWindow(form.postalCode, "express").label, price: formatCents(14_900) },
                    ] satisfies { id: ShippingChoice; title: string; copy: string; price: string }[]
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setShippingMethod(option.id)}
                      className={cn(
                        "flex items-start gap-3 rounded-[14px] border p-3.5 text-left transition-colors",
                        shippingMethod === option.id ? "border-ink bg-paper" : "border-line hover:border-line-strong",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                          shippingMethod === option.id ? "border-ink bg-ink text-paper" : "border-line-strong",
                        )}
                      >
                        {shippingMethod === option.id ? <Check className="size-2.5" /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-medium">{option.title}</span>
                          <span className="text-[12px] font-medium tabular">{option.price}</span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-[11px] text-subtle">
                          <Clock className="size-3" />
                          {option.copy}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="animate-rise">
              <h2 className="text-[17px] font-medium">How do you want to pay?</h2>
              <p className="mt-1 text-[12.5px] text-muted">
                This build uses a demo gateway. Pick a method and the order is marked paid immediately — no money moves.
              </p>

              <div className="mt-5 space-y-2.5">
                {PAYMENT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = paymentMethod === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setPaymentMethod(option.id)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-[14px] border p-4 text-left transition-colors",
                        selected ? "border-ink bg-paper" : "border-line hover:border-line-strong",
                      )}
                    >
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", selected ? "bg-ink text-paper" : "bg-paper-deep text-muted")}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-[13px] font-medium">{option.title}</span>
                          {selected ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-success">
                              <Check className="size-2.5" /> Selected
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] leading-relaxed text-subtle">{option.copy}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-[12px] bg-paper px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
                <Lock className="mt-0.5 size-4 shrink-0 text-subtle" />
                {paymentMethod === "cod"
                  ? "Cash on delivery confirmed — the courier collects the amount at the door. Stock is reserved now."
                  : "The mock gateway confirms in about a second and writes a payment event the seller dashboard can see."}
              </div>

              <div className="mt-6 rounded-[14px] border border-line px-4 py-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">
                  <MapPin className="size-3.5" />
                  Delivering to
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">
                  {form.name} · {form.line1}
                  {form.line2 ? `, ${form.line2}` : ""}, {form.city}, {form.region} {form.postalCode}
                </p>
                <p className="mt-1 text-[11.5px] text-subtle">
                  Arrives {delivery.label} · {shippingMethod === "express" ? "Express" : "Standard"} delivery
                </p>
                <button type="button" onClick={() => setStep(2)} className="mt-2 text-[11.5px] font-medium text-accent hover:underline">
                  Edit address
                </button>
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="mt-5 flex items-start gap-2 rounded-[12px] bg-[#fdecec] px-3.5 py-3 text-[12px] leading-relaxed text-danger">
              <X className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((current) => (current - 1) as 1 | 2 | 3)}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line-strong px-5 text-[12.5px] font-medium text-ink transition-colors hover:bg-paper"
              >
                <ArrowLeft className="size-3.5" />
                Back
              </button>
            ) : null}

            {step < 3 ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[12.5px] font-medium text-paper transition-colors hover:bg-ink-soft sm:flex-none sm:min-w-[190px]"
              >
                Continue
                <ChevronRight className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void placeOrder()}
                disabled={placing}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[12.5px] font-medium text-white shadow-[0_14px_30px_-16px_rgba(44,107,250,0.9)] transition-colors hover:bg-accent-hover disabled:opacity-70 sm:flex-none sm:min-w-[230px]"
              >
                {placing ? "Contacting gateway…" : `Pay ${formatCents(totalCents)}`}
                {placing ? null : <Lock className="size-3.5" />}
              </button>
            )}
          </div>
        </div>

        <aside className="rounded-[22px] border border-line bg-surface p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-subtle">Your order</p>
            <Link to="/cart" className="text-[11px] font-medium text-accent hover:underline">
              Edit bag
            </Link>
          </div>

          <ul className="mt-4 space-y-3">
            {lines.map((line) => (
              <li key={line.id} className="flex items-center gap-3">
                <ProductArt
                  slug={line.category?.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-")}
                  name={line.name}
                  className="size-12 shrink-0 rounded-[10px]"
                  showChip={false}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium">{line.name}</p>
                  <p className="text-[10.5px] text-subtle tabular">Qty {line.qty}</p>
                </div>
                <p className="shrink-0 text-[12px] font-medium tabular">{formatCents(line.priceCents * line.qty)}</p>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal ({count})</dt>
              <dd className="tabular">{formatCents(subtotalCents)}</dd>
            </div>
            {discountCents > 0 ? (
              <div className="flex justify-between text-success">
                <dt>Discount ({coupon?.code})</dt>
                <dd className="tabular">−{formatCents(discountCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-muted">{shippingMethod === "express" ? "Express shipping" : "Shipping"}</dt>
              <dd className="tabular">{shippingCents === 0 ? "Free" : formatCents(shippingCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-[15px] font-semibold">
              <dt>Total</dt>
              <dd className="tabular">{formatCents(totalCents)}</dd>
            </div>
          </dl>
          <p className="mt-1 text-right text-[10.5px] text-subtle">Inclusive of all taxes</p>

          <div className="mt-5 space-y-2 border-t border-line pt-4 text-[11px] text-muted">
            <p className="flex items-center gap-1.5">
              <Shield className="size-3.5 text-subtle" /> 30-day returns, two-year warranty
            </p>
            <p className="flex items-center gap-1.5">
              <Package className="size-3.5 text-subtle" /> Dispatched within 24 hours
            </p>
            <p className="flex items-center gap-1.5">
              <Truck className="size-3.5 text-subtle" /> Estimated {delivery.label}
            </p>
          </div>
        </aside>
      </div>

      {placing ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 backdrop-blur-sm" role="status" aria-live="polite">
          <div className="w-[min(360px,90vw)] rounded-[22px] border border-line bg-surface p-7 text-center shadow-lift">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
              <Lock className="size-5" />
            </span>
            <p className="mt-4 text-[15px] font-medium">Confirming your payment</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              {paymentMethod === "cod" ? "Reserving your order…" : "Talking to the demo gateway…"}
            </p>
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-paper-deep">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
            </div>
          </div>
        </div>
      ) : null}

      {(suggestions?.products ?? []).length > 0 && step === 1 ? (
        <p className="mt-8 flex items-center gap-1.5 text-[11.5px] text-subtle">
          <Sparkles className="size-3.5" />
          Buyers often add {suggestions?.products.map((product) => product.name).slice(0, 2).join(" and ")} — the catalogue keeps them in one order.
        </p>
      ) : null}
    </div>
  );
}
