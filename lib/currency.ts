/**
 * Display currencies. All prices are stored and charged in TZS; other
 * currencies are converted for display only, at daily reference rates.
 */
export const currencies = ["TZS", "USD", "EUR", "GBP", "AUD", "INR"] as const;
export type Currency = (typeof currencies)[number];
export const baseCurrency: Currency = "TZS";
export const CURRENCY_STORAGE_KEY = "ema-currency";

/** Units of each currency per 1 USD. */
export type Rates = Record<Currency, number>;

/** Used when the live rate feed is unreachable (approximate, Dec 2026). */
export const FALLBACK_RATES: Rates = { USD: 1, TZS: 2450, EUR: 0.86, GBP: 0.75, AUD: 1.52, INR: 88 };

export const currencyLabels: Record<Currency, { symbol: string; name: string }> = {
  TZS: { symbol: "TSh", name: "Tanzanian shilling" },
  USD: { symbol: "$", name: "US dollar" },
  EUR: { symbol: "€", name: "Euro" },
  GBP: { symbol: "£", name: "Pound sterling" },
  AUD: { symbol: "A$", name: "Australian dollar" },
  INR: { symbol: "₹", name: "Indian rupee" },
};

export const isCurrency = (v: unknown): v is Currency => typeof v === "string" && (currencies as readonly string[]).includes(v);

export function convertFromTZS(amountTZS: number, to: Currency, rates: Rates): number {
  if (to === "TZS") return amountTZS;
  return (amountTZS / rates.TZS) * rates[to];
}

export function formatMoney(amount: number, currency: Currency, intl = "en-GB"): string {
  const whole = currency === "TZS" || currency === "INR" ? amount >= 100 : amount >= 1000;
  return new Intl.NumberFormat(intl, {
    style: "currency",
    currency,
    currencyDisplay: currency === "TZS" ? "code" : "narrowSymbol",
    maximumFractionDigits: whole ? 0 : 2,
    minimumFractionDigits: whole ? 0 : 2,
  }).format(amount);
}
