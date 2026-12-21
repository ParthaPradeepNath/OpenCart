export const FREE_SHIPPING_FROM_CENTS = 149_900;
export const FLAT_SHIPPING_CENTS = 9_900;
export const EXPRESS_SHIPPING_CENTS = 14_900;

export type ShippingChoice = "standard" | "express";

export function shippingCentsFor(
  method: ShippingChoice,
  subtotalCents: number
) {
  if (method === "express") return EXPRESS_SHIPPING_CENTS;
  return subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : FLAT_SHIPPING_CENTS;
}

export const PRICE_BANDS = [
  {
    id: "under-1000",
    label: "Under ₹1,000",
    minPriceCents: 0,
    maxPriceCents: 99_900,
  },
  {
    id: "1000-5000",
    label: "₹1,000 – ₹5,000",
    minPriceCents: 99_900,
    maxPriceCents: 499_900,
  },
  {
    id: "5000-15000",
    label: "₹5,000 – ₹15,000",
    minPriceCents: 499_900,
    maxPriceCents: 1_499_900,
  },
  {
    id: "above-15000",
    label: "Above ₹15,000",
    minPriceCents: 1_499_900,
    maxPriceCents: undefined,
  },
] as const;

export type PriceBand = (typeof PRICE_BANDS)[number];

const DAY = 86_400_000;

function formatDay(date: Date) {
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function deliveryWindow(
  pin: string | undefined,
  method: ShippingChoice = "standard"
) {
  const first = pin && /^\d/.test(pin) ? Number(pin[0]) : 5;
  const metro =
    pin?.startsWith("56") ||
    pin?.startsWith("11") ||
    pin?.startsWith("40") ||
    pin?.startsWith("60");
  const min = method === "express" ? 1 : metro ? 1 : 2;
  const max = method === "express" ? 2 : metro ? 3 : 5;
  const from = new Date(Date.now() + min * DAY);
  const to = new Date(Date.now() + max * DAY);
  const label =
    min === max ? formatDay(to) : `${formatDay(from)} – ${formatDay(to)}`;
  return { minDays: min, maxDays: max, label, zone: first };
}

const SHIPPING_KEY = "opencart.store.shipping.v1";

export function readShipping(): ShippingChoice {
  try {
    return window.sessionStorage.getItem(SHIPPING_KEY) === "express"
      ? "express"
      : "standard";
  } catch {
    return "standard";
  }
}

export function writeShipping(method: ShippingChoice) {
  try {
    window.sessionStorage.setItem(SHIPPING_KEY, method);
  } catch {
    return;
  }
}

const COUPON_KEY = "opencart.store.coupon.v1";

export type AppliedCoupon = {
  code: string;
  discountCents: number;
  freeShipping: boolean;
};

export function readCoupon(): AppliedCoupon | null {
  try {
    const raw = window.sessionStorage.getItem(COUPON_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppliedCoupon;
    return parsed && typeof parsed.code === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCoupon(coupon: AppliedCoupon | null) {
  try {
    if (coupon)
      window.sessionStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
    else window.sessionStorage.removeItem(COUPON_KEY);
  } catch {
    return;
  }
}
