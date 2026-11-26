import "server-only";
import { randomBytes } from "crypto";
import type { PaymentProvider, WebhookEvent } from "../types";
import { hmacSha256, safeEqual } from "../crypto";
import { site } from "@/lib/site";

const secret = () => process.env.MOCK_WEBHOOK_SECRET || "dev-mock-secret-change-me";

/**
 * MOCK PROVIDER — for local development and demos.
 * Mobile money: returns "pending" and a link to /checkout/mock-pay, which
 * simulates the USSD push prompt; approving it POSTs a signed webhook exactly
 * like a real gateway would. Cards: redirects to the same simulator.
 */
export const mockProvider: PaymentProvider = {
  id: "mock",
  displayName: "Mock (test mode)",
  supports: () => true,

  async initiate(p) {
    const reference = `MOCK-${randomBytes(6).toString("hex").toUpperCase()}`;
    const url = new URL("/checkout/mock-pay", site.url);
    url.searchParams.set("ref", reference);
    url.searchParams.set("order", p.orderNumber);
    url.searchParams.set("amount", String(p.amount));
    url.searchParams.set("method", p.method);
    url.searchParams.set("sig", hmacSha256(secret(), `${reference}|${p.orderNumber}|${p.amount}`));
    return {
      reference,
      status: "pending",
      redirectUrl: p.method === "card" ? url.toString() : undefined,
      instructions:
        p.method === "card"
          ? undefined
          : `Test mode: we've "sent" a payment prompt to ${p.customer.phone}. Open the simulator to approve it.`,
      raw: { simulatorUrl: url.toString() },
    };
  },

  async parseWebhook({ headers, rawBody }): Promise<WebhookEvent | null> {
    const sig = headers.get("x-mock-signature") ?? "";
    if (!safeEqual(sig, hmacSha256(secret(), rawBody))) return null;
    const body = JSON.parse(rawBody) as { reference: string; order: string; status: "succeeded" | "failed"; amount: number };
    return { reference: body.reference, orderNumber: body.order, status: body.status, amount: body.amount, raw: body };
  },
};

/** Used by the simulator page to sign its webhook call like a gateway would. */
export function signMockWebhook(body: string) {
  return hmacSha256(secret(), body);
}
export function verifyMockLink(ref: string, order: string, amount: string, sig: string) {
  return safeEqual(sig, hmacSha256(secret(), `${ref}|${order}|${amount}`));
}
