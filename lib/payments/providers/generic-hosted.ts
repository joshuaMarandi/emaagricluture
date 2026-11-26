import "server-only";
import type { PaymentProvider, WebhookEvent } from "../types";
import { PaymentError } from "../types";
import { hmacSha256, safeEqual, toMsisdn } from "../crypto";

/**
 * Configurable adapter for REST gateways that follow the common pattern:
 *   POST {base}{createPath} with bearer key  →  { reference, checkout_url?, status }
 *   webhook  →  JSON body signed with HMAC-SHA256 in a header
 *
 * Used for Snippe and Payme Africa. Their exact endpoint paths, request field
 * names and webhook signature header MUST be confirmed with each provider's
 * docs / sandbox — every one of them is overridable via env so you can align
 * without touching the rest of the app. Look for the `mapRequest` /
 * `mapResponse` / `mapWebhook` functions below if a field layout differs.
 */
export type GenericConfig = {
  id: string;
  displayName: string;
  envPrefix: string; // e.g. "SNIPPE" → SNIPPE_API_KEY, SNIPPE_BASE_URL, ...
  defaults: { createPath: string; statusPath?: string; signatureHeader: string };
};

export function createGenericHostedProvider(c: GenericConfig): PaymentProvider {
  const env = (k: string) => process.env[`${c.envPrefix}_${k}`];
  const conf = () => {
    const apiKey = env("API_KEY");
    const baseUrl = env("BASE_URL");
    const webhookSecret = env("WEBHOOK_SECRET");
    if (!apiKey || !baseUrl || !webhookSecret) throw new PaymentError(`${c.displayName}: ${c.envPrefix}_API_KEY / _BASE_URL / _WEBHOOK_SECRET missing`);
    return {
      apiKey,
      baseUrl,
      webhookSecret,
      createPath: env("CREATE_PATH") || c.defaults.createPath,
      statusPath: env("STATUS_PATH") || c.defaults.statusPath,
      signatureHeader: (env("SIGNATURE_HEADER") || c.defaults.signatureHeader).toLowerCase(),
    };
  };

  const channel = (m: string) =>
    ({ mpesa: "mpesa", tigopesa: "tigopesa", airtelmoney: "airtel", halopesa: "halopesa", card: "card" })[m] ?? m;

  return {
    id: c.id,
    displayName: c.displayName,
    supports: () => true,

    async initiate(p) {
      const k = conf();
      // mapRequest — adjust field names here to match the provider's docs
      const body = {
        amount: p.amount,
        currency: p.currency,
        reference: p.orderNumber,
        description: p.description,
        channel: channel(p.method),
        phone: toMsisdn(p.customer.phone),
        customer: { name: p.customer.name, email: p.customer.email, phone: toMsisdn(p.customer.phone) },
        callback_url: p.webhookUrl,
        redirect_url: p.returnUrl,
        cancel_url: p.cancelUrl,
      };
      const res = await fetch(k.baseUrl + k.createPath, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${k.apiKey}` },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) throw new PaymentError(`${c.displayName} HTTP ${res.status}: ${JSON.stringify(json)}`);
      // mapResponse
      const data = (json.data as Record<string, unknown>) ?? json;
      const reference = String(data.reference ?? data.id ?? data.transaction_id ?? p.orderNumber);
      const redirectUrl = (data.checkout_url ?? data.payment_url ?? data.redirect_url) as string | undefined;
      return {
        reference,
        status: "pending",
        redirectUrl: p.method === "card" ? redirectUrl : undefined,
        instructions: p.method === "card" ? undefined : "Check your phone and enter your PIN to approve the payment.",
        raw: json,
      };
    },

    async parseWebhook({ headers, rawBody }) {
      const k = conf();
      const sig = headers.get(k.signatureHeader) ?? "";
      const expectedHex = hmacSha256(k.webhookSecret, rawBody, "hex");
      const expectedB64 = hmacSha256(k.webhookSecret, rawBody, "base64");
      if (!sig || !(safeEqual(sig, expectedHex) || safeEqual(sig, expectedB64) || safeEqual(sig, `sha256=${expectedHex}`))) return null;
      // mapWebhook
      const body = JSON.parse(rawBody) as Record<string, unknown>;
      const data = (body.data as Record<string, unknown>) ?? body;
      const raw = String(data.status ?? data.payment_status ?? "").toLowerCase();
      const status: WebhookEvent["status"] = ["success", "successful", "succeeded", "completed", "paid"].includes(raw)
        ? "succeeded"
        : ["failed", "cancelled", "canceled", "rejected", "expired"].includes(raw)
          ? "failed"
          : "pending";
      return {
        reference: String(data.reference ?? data.id ?? data.transaction_id ?? ""),
        orderNumber: (data.order_id ?? data.merchant_reference ?? data.reference) as string | undefined,
        status,
        amount: data.amount != null ? Number(data.amount) : undefined,
        raw: body,
      };
    },
  };
}
