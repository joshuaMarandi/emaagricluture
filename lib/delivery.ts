/** Tanzania's regions, for the delivery address. */
export const TZ_REGIONS = [
  "Dar es Salaam",
  "Morogoro",
  "Arusha",
  "Dodoma",
  "Mwanza",
  "Kilimanjaro",
  "Tanga",
  "Mbeya",
  "Iringa",
  "Pwani",
  "Zanzibar (Unguja)",
  "Pemba",
  "Lindi",
  "Mtwara",
  "Ruvuma",
  "Njombe",
  "Songwe",
  "Rukwa",
  "Katavi",
  "Kigoma",
  "Tabora",
  "Singida",
  "Manyara",
  "Shinyanga",
  "Simiyu",
  "Mara",
  "Geita",
  "Kagera",
] as const;

/**
 * Delivery fee (TZS). PLACEHOLDER RATES — set your real courier pricing here.
 * Orders at or above FREE_DELIVERY_THRESHOLD ship free.
 */
export const FREE_DELIVERY_THRESHOLD = 150_000;
const LOCAL = new Set<string>(["Morogoro"]);
const METRO = new Set<string>(["Dar es Salaam", "Pwani", "Dodoma"]);

export function deliveryFee(region: string, subtotal: number): number {
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;
  if (LOCAL.has(region)) return 3_000;
  if (METRO.has(region)) return 5_000;
  return 10_000;
}
