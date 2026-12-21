export const CURRENCY = "INR";

const LOCALES: Record<string, string> = { INR: "en-IN", USD: "en-US" };

function localeFor(currency: string) {
  return LOCALES[currency] ?? "en-US";
}

const formatterCache = new Map<string, Intl.NumberFormat>();

function formatter(currency: string) {
  let cached = formatterCache.get(currency);
  if (!cached) {
    cached = new Intl.NumberFormat(localeFor(currency), {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: currency === "INR" ? 0 : 2,
    });
    formatterCache.set(currency, cached);
  }
  return cached;
}

const compactCache = new Map<string, Intl.NumberFormat>();

function compactFormatter(currency: string) {
  let cached = compactCache.get(currency);
  if (!cached) {
    cached = new Intl.NumberFormat(localeFor(currency), {
      style: "currency",
      currency,
      notation: "compact",
      maximumSignificantDigits: 3,
    });
    compactCache.set(currency, cached);
  }
  return cached;
}

export function formatCents(cents: number, currency = CURRENCY): string {
  return formatter(currency).format(cents / 100);
}

export function formatCompactCents(cents: number, currency = CURRENCY): string {
  return compactFormatter(currency).format(cents / 100);
}

/** Compact currency for chart axes and tiles, from a plain (non-cent) amount. */
export function formatCompactMoney(value: number, currency = CURRENCY): string {
  return compactFormatter(currency).format(value);
}

export function centsFromInput(input: string): number {
  const cleaned = input.replace(/[^0-9.-]/g, "");
  if (!cleaned) return 0;
  return Math.round(Number(cleaned) * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
