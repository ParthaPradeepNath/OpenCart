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
