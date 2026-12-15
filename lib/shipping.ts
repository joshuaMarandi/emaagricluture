import { z } from "zod";
import { TZ_REGIONS } from "@/lib/delivery";

/**
 * Shipping prices (TZS), edited by the team in Admin → Settings → Shipping and
 * stored in `site_content` under the "shipping" key. Shared by the server
 * (authoritative price at checkout) and the browser (live preview).
 */

export const HOME_COUNTRY = "TZ";

/** International zones. Countries are ISO 3166-1 alpha-2 codes; names come from Intl.DisplayNames. */
export const ZONES = [
  { id: "east-africa", label: "East Africa", countries: ["KE", "UG", "RW", "BI", "CD", "SS", "ET", "SO", "DJ", "ER"] },
  {
    id: "africa",
    label: "Rest of Africa",
    countries: ["ZA", "ZM", "MW", "MZ", "ZW", "BW", "NA", "AO", "MG", "MU", "SC", "KM", "NG", "GH", "CI", "SN", "CM", "EG", "MA", "TN", "DZ", "SD", "LS", "SZ"],
  },
  {
    id: "middle-east",
    label: "Middle East",
    countries: ["AE", "SA", "QA", "OM", "KW", "BH", "JO", "LB", "IL", "TR", "IR", "IQ"],
  },
  {
    id: "europe",
    label: "Europe & UK",
    countries: ["GB", "IE", "DE", "FR", "NL", "BE", "LU", "IT", "ES", "PT", "AT", "CH", "DK", "SE", "NO", "FI", "IS", "PL", "CZ", "SK", "HU", "RO", "BG", "GR", "HR", "SI", "EE", "LV", "LT", "CY", "MT"],
  },
  {
    id: "asia",
    label: "Asia",
    countries: ["IN", "PK", "BD", "LK", "NP", "CN", "HK", "JP", "KR", "SG", "MY", "TH", "VN", "ID", "PH", "TW"],
  },
  { id: "americas", label: "Americas", countries: ["US", "CA", "MX", "BR", "AR", "CL", "CO", "PE"] },
  { id: "oceania", label: "Australia & Oceania", countries: ["AU", "NZ", "FJ", "PG"] },
] as const;
export type ZoneId = (typeof ZONES)[number]["id"];
export const ZONE_IDS = ZONES.map((z) => z.id) as [ZoneId, ...ZoneId[]];

export type ShippingSettings = {
  /** Orders in Tanzania at/above this subtotal ship free. 0 = never free. */
  freeThreshold: number;
  /** Delivery fee per Tanzanian region. */
  regions: Record<string, number>;
  /** International zones; disabled zones can't be chosen at checkout. */
  zones: Record<ZoneId, { enabled: boolean; fee: number }>;
};

const LOCAL = new Set(["Morogoro"]);
const METRO = new Set(["Dar es Salaam", "Pwani", "Dodoma"]);

/** Starting prices (the old built-in rates). International shipping starts switched off. */
export const DEFAULT_SHIPPING: ShippingSettings = {
  freeThreshold: 150_000,
  regions: Object.fromEntries(TZ_REGIONS.map((r) => [r, LOCAL.has(r) ? 3_000 : METRO.has(r) ? 5_000 : 10_000])),
  zones: {
    "east-africa": { enabled: false, fee: 60_000 },
    africa: { enabled: false, fee: 150_000 },
    "middle-east": { enabled: false, fee: 180_000 },
    europe: { enabled: false, fee: 200_000 },
    asia: { enabled: false, fee: 200_000 },
    americas: { enabled: false, fee: 250_000 },
    oceania: { enabled: false, fee: 250_000 },
  },
};

const money = z.coerce.number().int().min(0).max(100_000_000);
export const shippingSchema = z.object({
  freeThreshold: money,
  regions: z.record(z.string(), money),
  zones: z.record(z.string(), z.object({ enabled: z.boolean(), fee: money })),
});

/** Merges stored values over the defaults, ignoring anything malformed or unknown. */
export function normalizeShipping(raw: unknown): ShippingSettings {
  const parsed = shippingSchema.safeParse(raw);
  if (!parsed.success) return DEFAULT_SHIPPING;
  const v = parsed.data;
  return {
    freeThreshold: v.freeThreshold,
    regions: Object.fromEntries(TZ_REGIONS.map((r) => [r, v.regions[r] ?? DEFAULT_SHIPPING.regions[r]])),
    zones: Object.fromEntries(ZONE_IDS.map((id) => [id, v.zones[id] ?? DEFAULT_SHIPPING.zones[id]])) as ShippingSettings["zones"],
  };
}

export function zoneOf(country: string) {
  return ZONES.find((z) => (z.countries as readonly string[]).includes(country)) ?? null;
}

/** Countries we currently ship to (Tanzania first), as ISO codes. */
export function shippableCountries(s: ShippingSettings): string[] {
  return [HOME_COUNTRY, ...ZONES.filter((z) => s.zones[z.id]?.enabled).flatMap((z) => [...z.countries])];
}

export const shipsAbroad = (s: ShippingSettings) => ZONE_IDS.some((id) => s.zones[id]?.enabled);

/**
 * Delivery fee in TZS, or null when we don't ship there.
 * `region` is a Tanzanian region for TZ; ignored abroad (one price per zone).
 */
export function shippingFee(s: ShippingSettings, dest: { country: string; region?: string }, subtotal: number): number | null {
  if (dest.country === HOME_COUNTRY) {
    if (s.freeThreshold > 0 && subtotal >= s.freeThreshold) return 0;
    const fee = dest.region ? s.regions[dest.region] : undefined;
    return fee ?? null;
  }
  const zone = zoneOf(dest.country);
  if (!zone || !s.zones[zone.id]?.enabled) return null;
  return s.zones[zone.id].fee;
}

/** Localised country name, e.g. "KE" → "Kenya" / "Kenia". */
export function countryName(code: string, locale = "en"): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
