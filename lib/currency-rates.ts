import "server-only";
import { currencies, FALLBACK_RATES, type Rates } from "@/lib/currency";

/**
 * Daily reference rates (USD base) from open.er-api.com — free, no key.
 * Cached for 12 hours; falls back to built-in rates if the feed is down.
 */
export async function getRates(): Promise<Rates> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 43_200 } });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (json.result !== "success" || !json.rates) throw new Error("bad payload");
    const out = { ...FALLBACK_RATES };
    for (const c of currencies) {
      const r = json.rates[c];
      if (typeof r === "number" && r > 0) out[c] = r;
    }
    return out;
  } catch {
    return FALLBACK_RATES;
  }
}
