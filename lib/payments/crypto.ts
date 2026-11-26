import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

export function hmacSha256(secret: string, data: string, encoding: "hex" | "base64" = "hex") {
  return createHmac("sha256", secret).update(data).digest(encoding);
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Normalise Tanzanian MSISDNs to 255XXXXXXXXX. */
export function toMsisdn(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("255")) return digits;
  if (digits.startsWith("0")) return `255${digits.slice(1)}`;
  if (digits.length === 9) return `255${digits}`;
  return digits;
}
