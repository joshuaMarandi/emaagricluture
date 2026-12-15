import "server-only";
import { db } from "@/lib/data";
import { DEFAULT_SHIPPING, normalizeShipping, type ShippingSettings } from "@/lib/shipping";

export const SHIPPING_KEY = "shipping";

/** Current shipping prices; falls back to the defaults if the store is unreachable. */
export async function getShippingSettings(): Promise<ShippingSettings> {
  try {
    const content = await db().getContent();
    return normalizeShipping(content[SHIPPING_KEY] ?? DEFAULT_SHIPPING);
  } catch (e) {
    console.error("[shipping] using defaults:", (e as Error).message);
    return DEFAULT_SHIPPING;
  }
}
