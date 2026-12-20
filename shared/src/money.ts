export const CURRENCY = "USD";

const formatterCache = new Map<string, Intl.NumberFormat>();

function formatter(currency: string) {
  let cached = formatterCache.get(currency);
  if (!cached) {
    cached = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    formatterCache.set(currency, cached);
  }
  return cached;
}

export function formatCents(cents: number, currency = CURRENCY): string {
  return formatter(currency).format(cents / 100);
}

export function formatCompactCents(cents: number, currency = CURRENCY): string {
  const value = cents / 100;
  if (Math.abs(value) >= 1_000_000) {
    return `${formatter(currency).format(Number((value / 1_000_000).toFixed(1)))}M`;
  }
  return formatCents(cents, currency);
}

export function centsFromInput(input: string): number {
  const cleaned = input.replace(/[^0-9.-]/g, "");
  if (!cleaned) return 0;
  return Math.round(Number(cleaned) * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
