import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import type {
  CheckoutResult,
  PaymentMethod,
  SavedAddress,
  StoreCatalog,
} from "@opencart/shared";
import { formatCents } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";

import {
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
} from "@/components/common/icons";
import {
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_FROM_CENTS,
} from "@/constants/shipping";
import { ProductArt } from "@/features/product/components/product-art";
import { useSeo } from "@/hooks/use-seo";
import { useSession } from "@/hooks/use-session";
import { toast } from "@/lib/toast";
import { api } from "@/services/api-client";
import { useCart } from "@/stores/cart-store";
import type { ShippingChoice } from "@/types/shipping";
import { cn } from "@/utils/cn";
import {
  deliveryWindow,
  readCoupon,
  readShipping,
  shippingCentsFor,
  writeCoupon,
  writeShipping,
} from "@/utils/shipping";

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
const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  title: string;
  copy: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: "upi",
    title: "UPI",
    copy: "Pay by any UPI app. Simulated in this build.",
    icon: Sparkles,
  },
  {
    id: "card",
    title: "Card",
    copy: "Credit or debit. No card details are collected here.",
    icon: CreditCard,
  },
  {
    id: "cod",
    title: "Cash on delivery",
    copy: "Pay at the door. Stock is reserved the moment you order.",
    icon: Banknote,
  },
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
  const [shippingMethod, setShippingMethod] =
    useState<ShippingChoice>(readShipping);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());
  const prefilledAddress = useRef(false);

  useSeo({
    title: "Checkout",
    description: "Confirm delivery and payment for your OpenCart order.",
    path: "/checkout",
    noindex: true,
  });
  const { data: suggestions } = useQuery({
    queryKey: ["store", "catalog", "checkout-addons"],
    queryFn: () =>
      api.get<StoreCatalog>("/api/store/catalog", {
        sort: "best-selling",
        limit: 3,
      }),
    enabled: lines.length > 0,
  });
  const { data: storeTax } = useQuery({
    queryKey: ["store", "taxes"],
    queryFn: () =>
      api.get<{ country: string; region: string | null; rate: number }>(
        "/api/store/taxes"
      ),
    staleTime: 5 * 60 * 1000,
  });
  const { data: savedAddresses } = useQuery({
    queryKey: ["account", "addresses"],
    queryFn: () => api.get<{ items: SavedAddress[] }>("/api/account/addresses"),
    enabled: Boolean(user),
    retry: false,
  });

  useEffect(() => {
    if (prefilledAddress.current || !user) return;
    const address =
      savedAddresses?.items.find((item) => item.isDefault) ??
      savedAddresses?.items[0];
    if (!address) return;
    prefilledAddress.current = true;
    setForm((current) => ({
      ...current,
      name: current.name || user.name || "",
      email: current.email || user.email || "",
      line1: address.line1,
      line2: address.line2 ?? "",
      city: address.city,
      region: address.region,
      postalCode: address.postalCode,
    }));
  }, [user, savedAddresses]);

  const shippingCents =
    coupon?.freeShipping && shippingMethod === "standard"
      ? 0
      : shippingCentsFor(shippingMethod, subtotalCents);
  const discountCents = coupon?.discountCents ?? 0;
  const taxRate = storeTax?.rate ?? 0;
  const taxCents = Math.round(
    (Math.max(subtotalCents - discountCents, 0) * taxRate) / 100
  );
  const totalCents =
    Math.max(subtotalCents - discountCents, 0) + shippingCents + taxCents;
  const delivery = deliveryWindow(form.postalCode, shippingMethod);
  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-[560px] px-5 py-24 text-center">
        {" "}
        <h1 className="display text-[34px]">Nothing to check out yet</h1>{" "}
        <p className="text-muted mt-2 text-[13px]">
          Add something to your bag and we’ll bring you right back here.
        </p>{" "}
        <Link
          to="/shop"
          className="btn-primary mt-6 inline-flex h-10 items-center rounded-full px-5 text-[12.5px] font-medium"
        >
          {" "}
          Browse the catalogue{" "}
        </Link>{" "}
      </div>
    );
  }
  const set =
    (key: keyof Form) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));
  const stepOneValid =
    form.name.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim());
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
      setError(
        "Add a complete delivery address — street, city, state and a 6-digit PIN."
      );
      return;
    }
    setStep((current) => (current === 3 ? 3 : ((current + 1) as 1 | 2 | 3)));
  };
  const placeOrder = async () => {
    setError(null);
    setPlacing(true);
    try {
      const result = await api.post<CheckoutResult>("/api/store/orders", {
        customer: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
        },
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
      await api.post(
        `/api/store/orders/${encodeURIComponent(result.orderNo)}/pay`,
        { method: paymentMethod, token: result.token }
      );
      clear();
      writeCoupon(null);
      await queryClient.invalidateQueries({ queryKey: ["store", "catalog"] });
      navigate(
        `/order/${encodeURIComponent(result.orderNo)}?t=${result.token}`,
        { replace: true }
      );
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "The order didn’t go through. Nothing was charged.";
      setError(message);
      toast.error(message, { dismissible: true });
      setPlacing(false);
    }
  };
  return (
    <div className="mx-auto max-w-[1180px] px-5 pt-10 pb-24">
      {" "}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {" "}
        <div>
          {" "}
          <p className="text-subtle text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Secure checkout
          </p>{" "}
          <h1 className="display mt-2 text-[clamp(32px,4vw,46px)] leading-[1.03]">
            Almost yours
          </h1>{" "}
        </div>{" "}
        <Link
          to="/cart"
          className="btn-ghost inline-flex h-9 items-center px-3 text-[12px] font-medium"
        >
          {" "}
          Back to bag{" "}
        </Link>{" "}
      </div>{" "}
      <ol className="mt-7 flex items-center gap-2 text-[11.5px] sm:gap-3">
        {" "}
        {STEPS.map((item, index) => {
          const done = step > item.id;
          const current = step === item.id;
          return (
            <li key={item.id} className="flex items-center gap-2 sm:gap-3">
              {" "}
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
                      : "border-line text-subtle"
                )}
              >
                {" "}
                <span
                  className={cn(
                    "tabular grid size-4 place-items-center rounded-full text-[9.5px] font-semibold",
                    current
                      ? "bg-paper text-ink"
                      : done
                        ? "bg-success text-white"
                        : "bg-paper-deep text-subtle"
                  )}
                >
                  {" "}
                  {done ? <Check className="size-2.5" /> : item.id}{" "}
                </span>{" "}
                {item.label}{" "}
              </button>{" "}
              {index < STEPS.length - 1 ? (
                <ChevronRight className="text-subtle size-3" />
              ) : null}{" "}
            </li>
          );
        })}{" "}
      </ol>{" "}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_0.8fr] lg:items-start">
        {" "}
        <div className="border-line bg-surface rounded-[22px] border p-5 sm:p-7">
          {" "}
          {step === 1 ? (
            <div className="animate-rise">
              {" "}
              <h2 className="text-[17px] font-medium">
                Who is this order for?
              </h2>{" "}
              <p className="text-muted mt-1 text-[12.5px]">
                {" "}
                We send the receipt and tracking here. No account needed.{" "}
                {user ? null : (
                  <Link
                    to="/login?next=/checkout"
                    className="text-accent font-medium hover:underline"
                  >
                    {" "}
                    Sign in{" "}
                  </Link>
                )}{" "}
              </p>{" "}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {" "}
                <label className="sm:col-span-2">
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Full name
                  </span>{" "}
                  <input
                    value={form.name}
                    onChange={set("name")}
                    autoComplete="name"
                    placeholder="Asha Menon"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label>
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Email
                  </span>{" "}
                  <input
                    value={form.email}
                    onChange={set("email")}
                    type="email"
                    autoComplete="email"
                    placeholder="you@email.com"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label>
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Phone (optional)
                  </span>{" "}
                  <input
                    value={form.phone}
                    onChange={set("phone")}
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98400 00000"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
              </div>{" "}
              <div className="bg-paper text-muted mt-5 flex items-start gap-2 rounded-[12px] px-3.5 py-3 text-[11.5px] leading-relaxed">
                {" "}
                <Receipt className="text-subtle mt-0.5 size-4 shrink-0" /> The
                receipt is mocked in this build — no email is sent yet. Your
                order number appears on the confirmation page, which is your
                proof of purchase.{" "}
              </div>{" "}
            </div>
          ) : null}{" "}
          {step === 2 ? (
            <div className="animate-rise">
              {" "}
              <h2 className="text-[17px] font-medium">
                Where should it go?
              </h2>{" "}
              <p className="text-muted mt-1 text-[12.5px]">
                We deliver across India. The PIN code sets the estimate.
              </p>{" "}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {" "}
                <label className="sm:col-span-2">
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Address
                  </span>{" "}
                  <input
                    value={form.line1}
                    onChange={set("line1")}
                    autoComplete="address-line1"
                    placeholder="Flat, house no., street"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label className="sm:col-span-2">
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Landmark (optional)
                  </span>{" "}
                  <input
                    value={form.line2}
                    onChange={set("line2")}
                    autoComplete="address-line2"
                    placeholder="Area, colony"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label>
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    City
                  </span>{" "}
                  <input
                    value={form.city}
                    onChange={set("city")}
                    autoComplete="address-level2"
                    placeholder="Bengaluru"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label>
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    State
                  </span>{" "}
                  <input
                    value={form.region}
                    onChange={set("region")}
                    autoComplete="address-level1"
                    placeholder="Karnataka"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label>
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    PIN code
                  </span>{" "}
                  <input
                    value={form.postalCode}
                    onChange={set("postalCode")}
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder="560001"
                    className="border-line bg-paper focus:border-ink mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
                <label>
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Country
                  </span>{" "}
                  <input
                    value="India"
                    readOnly
                    className="border-line bg-paper-deep text-muted mt-1.5 h-11 w-full rounded-[12px] border px-3.5 text-[13px] outline-none"
                  />{" "}
                </label>{" "}
                <label className="sm:col-span-2">
                  {" "}
                  <span className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                    Gift note (optional)
                  </span>{" "}
                  <textarea
                    value={form.giftNote}
                    onChange={set("giftNote")}
                    rows={2}
                    placeholder="Printed on the packing slip, no prices shown."
                    className="border-line bg-paper focus:border-ink mt-1.5 w-full resize-none rounded-[12px] border px-3.5 py-2.5 text-[13px] transition-colors outline-none"
                  />{" "}
                </label>{" "}
              </div>{" "}
              <div className="mt-6">
                {" "}
                <p className="text-subtle text-[11px] font-medium tracking-[0.1em] uppercase">
                  Delivery speed
                </p>{" "}
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {" "}
                  {(
                    [
                      {
                        id: "standard" as const,
                        title: "Standard",
                        copy: deliveryWindow(form.postalCode, "standard").label,
                        price:
                          subtotalCents >= FREE_SHIPPING_FROM_CENTS
                            ? "Free"
                            : formatCents(FLAT_SHIPPING_CENTS),
                      },
                      {
                        id: "express" as const,
                        title: "Express",
                        copy: deliveryWindow(form.postalCode, "express").label,
                        price: formatCents(14_900),
                      },
                    ] satisfies {
                      id: ShippingChoice;
                      title: string;
                      copy: string;
                      price: string;
                    }[]
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setShippingMethod(option.id);
                        writeShipping(option.id);
                      }}
                      className={cn(
                        "flex items-start gap-3 rounded-[14px] border p-3.5 text-left transition-colors",
                        shippingMethod === option.id
                          ? "border-ink bg-paper"
                          : "border-line hover:border-line-strong"
                      )}
                    >
                      {" "}
                      <span
                        className={cn(
                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                          shippingMethod === option.id
                            ? "border-ink bg-ink text-paper"
                            : "border-line-strong"
                        )}
                      >
                        {" "}
                        {shippingMethod === option.id ? (
                          <Check className="size-2.5" />
                        ) : null}{" "}
                      </span>{" "}
                      <span className="min-w-0 flex-1">
                        {" "}
                        <span className="flex items-center justify-between gap-2">
                          {" "}
                          <span className="text-[12.5px] font-medium">
                            {option.title}
                          </span>{" "}
                          <span className="tabular text-[12px] font-medium">
                            {option.price}
                          </span>{" "}
                        </span>{" "}
                        <span className="text-subtle mt-0.5 flex items-center gap-1 text-[11px]">
                          {" "}
                          <Clock className="size-3" /> {option.copy}{" "}
                        </span>{" "}
                      </span>{" "}
                    </button>
                  ))}{" "}
                </div>{" "}
              </div>{" "}
            </div>
          ) : null}{" "}
          {step === 3 ? (
            <div className="animate-rise">
              {" "}
              <h2 className="text-[17px] font-medium">
                How do you want to pay?
              </h2>{" "}
              <p className="text-muted mt-1 text-[12.5px]">
                {" "}
                This build uses a demo gateway. Pick a method and the order is
                marked paid immediately — no money moves.{" "}
              </p>{" "}
              <div className="mt-5 space-y-2.5">
                {" "}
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
                        selected
                          ? "border-ink bg-paper"
                          : "border-line hover:border-line-strong"
                      )}
                    >
                      {" "}
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full",
                          selected
                            ? "bg-ink text-paper"
                            : "bg-paper-deep text-muted"
                        )}
                      >
                        {" "}
                        <Icon className="size-4" />{" "}
                      </span>{" "}
                      <span className="min-w-0 flex-1">
                        {" "}
                        <span className="flex items-center gap-2">
                          {" "}
                          <span className="text-[13px] font-medium">
                            {option.title}
                          </span>{" "}
                        </span>{" "}
                        <span className="text-subtle mt-0.5 block text-[11.5px] leading-relaxed">
                          {option.copy}
                        </span>{" "}
                      </span>{" "}
                    </button>
                  );
                })}{" "}
              </div>{" "}
              <div className="bg-paper text-muted mt-5 flex items-start gap-2 rounded-[12px] px-3.5 py-3 text-[11.5px] leading-relaxed">
                {" "}
                <Lock className="text-subtle mt-0.5 size-4 shrink-0" />{" "}
                {paymentMethod === "cod"
                  ? "Cash on delivery confirmed — the courier collects the amount at the door. Stock is reserved now."
                  : "The mock gateway confirms in about a second and writes a payment event the seller dashboard can see."}{" "}
              </div>{" "}
              <div className="border-line mt-6 rounded-[14px] border px-4 py-3.5">
                {" "}
                <p className="text-subtle flex items-center gap-1.5 text-[11px] font-medium tracking-[0.1em] uppercase">
                  {" "}
                  <MapPin className="size-3.5" /> Delivering to{" "}
                </p>{" "}
                <p className="text-ink-soft mt-1.5 text-[12.5px] leading-relaxed">
                  {" "}
                  {form.name} · {form.line1}{" "}
                  {form.line2 ? `, ${form.line2}` : ""}, {form.city},{" "}
                  {form.region} {form.postalCode}{" "}
                </p>{" "}
                <p className="text-subtle mt-1 text-[11.5px]">
                  {" "}
                  Arrives {delivery.label} ·{" "}
                  {shippingMethod === "express" ? "Express" : "Standard"}{" "}
                  delivery{" "}
                </p>{" "}
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-accent mt-2 text-[11.5px] font-medium hover:underline"
                >
                  {" "}
                  Edit address{" "}
                </button>{" "}
              </div>{" "}
            </div>
          ) : null}{" "}
          {error ? (
            <p className="text-danger mt-5 flex items-start gap-2 rounded-[12px] bg-[#fdecec] px-3.5 py-3 text-[12px] leading-relaxed">
              {" "}
              <X className="mt-0.5 size-3.5 shrink-0" /> {error}{" "}
            </p>
          ) : null}{" "}
          <div className="border-line mt-7 flex flex-wrap items-center gap-3 border-t pt-5">
            {" "}
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((current) => (current - 1) as 1 | 2 | 3)}
                className="btn-secondary text-ink inline-flex h-11 items-center rounded-full px-5 text-[12.5px] font-medium"
              >
                {" "}
                Back{" "}
              </button>
            ) : null}{" "}
            {step < 3 ? (
              <button
                type="button"
                onClick={goNext}
                className="btn-primary inline-flex h-11 flex-1 items-center justify-center rounded-full px-6 text-[12.5px] font-medium sm:min-w-[190px] sm:flex-none"
              >
                {" "}
                Continue{" "}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void placeOrder()}
                disabled={placing}
                className="btn-primary inline-flex h-11 flex-1 items-center justify-center rounded-full px-6 text-[12.5px] font-medium disabled:opacity-70 sm:min-w-[230px] sm:flex-none"
              >
                {" "}
                {placing ? "Contacting gateway…" : "Pay"}{" "}
              </button>
            )}{" "}
          </div>{" "}
        </div>{" "}
        <aside className="border-line bg-surface rounded-[22px] border p-5 lg:sticky lg:top-24">
          {" "}
          <div className="flex items-center justify-between">
            {" "}
            <p className="text-subtle text-[10.5px] font-semibold tracking-[0.16em] uppercase">
              Your order
            </p>{" "}
            <Link
              to="/cart"
              className="text-accent text-[11px] font-medium hover:underline"
            >
              {" "}
              Edit bag{" "}
            </Link>{" "}
          </div>{" "}
          <ul className="mt-4 space-y-3">
            {" "}
            {lines.map((line) => (
              <li key={line.id} className="flex items-center gap-3">
                {" "}
                {line.imageUrl ? (
                  <img
                    src={line.imageUrl}
                    srcSet={line.imageSrcSet ?? undefined}
                    sizes="48px"
                    alt={line.name}
                    className="size-12 shrink-0 rounded-[10px] object-cover"
                  />
                ) : (
                  <ProductArt
                    slug={line.category
                      ?.toLowerCase()
                      .replace(/ & /g, "-")
                      .replace(/ /g, "-")}
                    name={line.name}
                    className="size-12 shrink-0 rounded-[10px]"
                    showChip={false}
                  />
                )}{" "}
                <div className="min-w-0 flex-1">
                  {" "}
                  <p className="truncate text-[12px] font-medium">
                    {line.name}
                  </p>{" "}
                  <p className="text-subtle tabular text-[10.5px]">
                    Qty {line.qty}
                  </p>{" "}
                </div>{" "}
                <p className="tabular shrink-0 text-[12px] font-medium">
                  {formatCents(line.priceCents * line.qty)}
                </p>{" "}
              </li>
            ))}{" "}
          </ul>{" "}
          <dl className="border-line mt-5 space-y-2.5 border-t pt-4 text-[12.5px]">
            {" "}
            <div className="flex justify-between">
              {" "}
              <dt className="text-muted">Subtotal ({count})</dt>{" "}
              <dd className="tabular">{formatCents(subtotalCents)}</dd>{" "}
            </div>{" "}
            {discountCents > 0 ? (
              <div className="text-success flex justify-between">
                {" "}
                <dt>Discount ({coupon?.code})</dt>{" "}
                <dd className="tabular">−{formatCents(discountCents)}</dd>{" "}
              </div>
            ) : null}{" "}
            <div className="flex justify-between">
              {" "}
              <dt className="text-muted">
                {shippingMethod === "express" ? "Express shipping" : "Shipping"}
              </dt>{" "}
              <dd className="tabular">
                {shippingCents === 0 ? "Free" : formatCents(shippingCents)}
              </dd>{" "}
            </div>{" "}
            {taxCents > 0 ? (
              <div className="flex justify-between">
                {" "}
                <dt className="text-muted">
                  {storeTax?.region ? `${storeTax.region} tax` : "Tax"} (
                  {taxRate}%)
                </dt>{" "}
                <dd className="tabular">{formatCents(taxCents)}</dd>{" "}
              </div>
            ) : null}{" "}
            <div className="border-line flex justify-between border-t pt-3 text-[15px] font-semibold">
              {" "}
              <dt>Total</dt>{" "}
              <dd className="tabular">{formatCents(totalCents)}</dd>{" "}
            </div>{" "}
          </dl>{" "}
          <p className="text-subtle mt-1 text-right text-[10.5px]">
            Tax is charged on the discounted subtotal
          </p>{" "}
          <div className="border-line text-muted mt-5 space-y-2 border-t pt-4 text-[11px]">
            {" "}
            <p className="flex items-center gap-1.5">
              {" "}
              <Shield className="text-subtle size-3.5" /> 30-day returns,
              two-year warranty{" "}
            </p>{" "}
            <p className="flex items-center gap-1.5">
              {" "}
              <Package className="text-subtle size-3.5" /> Dispatched within 24
              hours{" "}
            </p>{" "}
            <p className="flex items-center gap-1.5">
              {" "}
              <Truck className="text-subtle size-3.5" /> Estimated{" "}
              {delivery.label}{" "}
            </p>{" "}
          </div>{" "}
        </aside>{" "}
      </div>{" "}
      {placing ? (
        <div
          className="bg-ink/30 fixed inset-0 z-50 grid place-items-center backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          {" "}
          <div className="border-line bg-surface shadow-lift w-[min(360px,90vw)] rounded-[22px] border p-7 text-center">
            {" "}
            <span className="bg-accent-soft text-accent mx-auto grid size-12 place-items-center rounded-full">
              {" "}
              <Lock className="size-5" />{" "}
            </span>{" "}
            <p className="mt-4 text-[15px] font-medium">
              Confirming your payment
            </p>{" "}
            <p className="text-muted mt-1 text-[12px] leading-relaxed">
              {" "}
              {paymentMethod === "cod"
                ? "Reserving your order…"
                : "Talking to the demo gateway…"}{" "}
            </p>{" "}
            <div className="bg-paper-deep mt-4 h-1 overflow-hidden rounded-full">
              {" "}
              <div className="bg-accent h-full w-1/2 animate-pulse rounded-full" />{" "}
            </div>{" "}
          </div>{" "}
        </div>
      ) : null}{" "}
      {(suggestions?.products ?? []).length > 0 && step === 1 ? (
        <p className="text-subtle mt-8 flex items-center gap-1.5 text-[11.5px]">
          {" "}
          <Sparkles className="size-3.5" /> Buyers often add{" "}
          {suggestions?.products
            .map((product) => product.name)
            .slice(0, 2)
            .join(" and ")}{" "}
          — the catalogue keeps them in one order.{" "}
        </p>
      ) : null}{" "}
    </div>
  );
}
