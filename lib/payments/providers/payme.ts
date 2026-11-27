import "server-only";
import { randomBytes } from "crypto";
import type { InitiateParams, PaymentProvider, WebhookEvent } from "../types";
import { PaymentError } from "../types";
import { hmacSha256, safeEqual, toMsisdn } from "../crypto";

/**
 * PAYME AFRICA adapter — https://paymeafrica.com/docs
 *
 *  - Mobile money (M-Pesa, Mixx/Tigo Pesa, Airtel Money, Halopesa): `action: "collection"`
 *    sends a USSD push to the customer's phone; the network is detected from the number.
 *  - Cards: `action: "checkout"` returns `payment_gateway_url`, a hosted card page
 *    (billing_* fields are required by the card processor).
 *  - Final result arrives on our webhook (callback_url) and can also be polled with /query.
 *
 * Auth (every request): X-App-ID, X-Timestamp (unix seconds) and
 *   X-Signature = base64( HMAC-SHA256( minifiedJsonBody + timestamp, APP_SECRET ) )
 * Callback auth: X-Middleware-Signature = base64( HMAC-SHA256( rawBody + X-Timestamp, secret ) )
 *
 * Env:
 *   PAYME_APP_ID, PAYME_APP_SECRET              (required)
 *   PAYME_WEBHOOK_SECRET                         (optional — defaults to PAYME_APP_SECRET)
 *   PAYME_SANDBOX=true                           (sends X-Sandbox: 1; simulated, isolated balance)
 *   PAYME_BASE_URL                               (optional — default https://portal.paymeafrica.com/api/v1)
 */
const BASE = () => (process.env.PAYME_BASE_URL || "https://portal.paymeafrica.com/api/v1").replace(/\/+$/, "");

function cfg() {
  const appId = process.env.PAYME_APP_ID;
  const appSecret = process.env.PAYME_APP_SECRET;
  if (!appId || !appSecret) throw new PaymentError("PAYME_APP_ID / PAYME_APP_SECRET missing");
  return {
    appId,
    appSecret,
    webhookSecret: process.env.PAYME_WEBHOOK_SECRET || appSecret,
    sandbox: process.env.PAYME_SANDBOX === "true" || process.env.PAYME_SANDBOX === "1",
  };
}

type PaymeResponse = {
  status?: string;
  message?: string;
  transaction_id?: string | number;
  payment_status?: string;
  payment_gateway_url?: string;
  result?: string;
  resultcode?: string;
  retry_after?: number;
  provider_checked?: boolean;
  provider_message?: string | null;
  amount?: number | string;
  reference?: string;
  provider_response?: { result?: string; resultcode?: string; message?: string };
  data?: Record<string, unknown>;
  [k: string]: unknown;
};

/** Signed POST. The exact string that is signed is the exact string that is sent. */
async function call(path: string, payload: Record<string, unknown>) {
  const { appId, appSecret, sandbox } = cfg();
  const body = JSON.stringify(payload); // minified
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-App-ID": appId,
    "X-Timestamp": timestamp,
    "X-Signature": hmacSha256(appSecret, body + timestamp, "base64"),
  };
  if (sandbox) headers["X-Sandbox"] = "1";

  const res = await fetch(BASE() + path, { method: "POST", headers, body, cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const json = (await res.json().catch(() => ({}))) as PaymeResponse;
  return { http: res.status, json };
}

const resultCode = (j: PaymeResponse) => String(j.provider_response?.resultcode ?? j.resultcode ?? "");

/** Friendly messages for the customer, keyed by Payme result codes. */
function userMessageFor(j: PaymeResponse, http: number) {
  const code = resultCode(j);
  const msg = String(j.message ?? j.provider_response?.message ?? "");
  if (code === "052" || /insufficient/i.test(msg)) return "Insufficient balance on that mobile money account. Top up or use another number.";
  if (code === "056" || /cancel/i.test(msg)) return "The payment was cancelled on the phone. Please try again.";
  if (code === "OUT_OF_RANGE") return "This amount is outside the allowed limit for mobile money. Try card payment or contact us.";
  if (http === 429) return "Too many payment attempts right now. Please wait a minute and try again.";
  if (code === "PROVIDER_UNAVAILABLE" || http === 503) return "The mobile network is not responding. Please try again in a moment.";
  return undefined;
}

function mapStatus(paymentStatus: unknown, result?: unknown): WebhookEvent["status"] {
  const s = String(paymentStatus ?? "").toUpperCase();
  if (s === "COMPLETED" || s === "SUCCESS" || s === "SUCCESSFUL") return "succeeded";
  if (s === "FAILED" || s === "CANCELLED" || s === "REJECTED") return "failed";
  if (!s && String(result ?? "").toUpperCase() === "FAILED") return "failed";
  return "pending";
}

/**
 * Payme requires a reference that is globally unique per client. Order numbers
 * alone could repeat across environments (dev / staging / live share an App ID),
 * so add a short random suffix. The webhook echoes this reference back.
 */
const newReference = (orderNumber: string) => `${orderNumber}-${randomBytes(3).toString("hex").toUpperCase()}`;

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  const first = parts.shift() || "Customer";
  return { first, last: parts.join(" ") || first };
}

async function collectMobileMoney(p: InitiateParams, reference: string) {
  const { http, json } = await call("/transact", {
    action: "collection",
    amount: Math.round(p.amount),
    msisdn: toMsisdn(p.customer.phone),
    reference,
    callback_url: p.webhookUrl,
  });

  // PROVIDER_TIMEOUT (HTTP 202): outcome unknown, still PENDING — wait for callback / query, never re-send
  if (resultCode(json) === "PROVIDER_TIMEOUT" || http === 202) {
    return { reference, status: "pending" as const, instructions: "Check your phone and enter your PIN to approve the payment.", raw: json };
  }
  const ok = http >= 200 && http < 300 && String(json.status ?? "").toLowerCase() === "success";
  const st = mapStatus(json.payment_status, json.provider_response?.result);
  if (!ok || st === "failed") {
    throw new PaymentError(`Payme collection failed (HTTP ${http}): ${JSON.stringify(json)}`, userMessageFor(json, http));
  }
  return {
    reference,
    status: st,
    instructions: "A payment request was sent to your phone. Enter your mobile money PIN to approve it.",
    raw: json,
  };
}

async function hostedCardCheckout(p: InitiateParams, reference: string) {
  const name = splitName(p.customer.name);
  const region = p.billing?.region || "Dar es Salaam";
  const { http, json } = await call("/transact", {
    action: "checkout",
    amount: Math.round(p.amount),
    reference,
    billing_firstname: name.first,
    billing_lastname: name.last,
    billing_address_1: (p.billing?.address || region).slice(0, 100),
    billing_city: region,
    billing_state_or_region: region,
    billing_postcode_or_pobox: p.billing?.postcode || "00000",
    billing_country: "TZ",
    billing_phone: toMsisdn(p.customer.phone),
    ...(p.customer.email ? { billing_email: p.customer.email } : {}),
    redirect_url: p.returnUrl,
    cancel_url: p.cancelUrl,
    callback_url: p.webhookUrl,
  });
  const url = (json.payment_gateway_url ?? (json.data as { payment_gateway_url?: string } | undefined)?.payment_gateway_url) as string | undefined;
  if (http < 200 || http >= 300 || !url) {
    throw new PaymentError(`Payme checkout failed (HTTP ${http}): ${JSON.stringify(json)}`, userMessageFor(json, http));
  }
  return { reference, status: "pending" as const, redirectUrl: url, raw: json };
}

/** Payme allows a live provider check at most every 30 s per transaction; don't hammer it. */
const lastQuery = new Map<string, number>();

export const paymeProvider: PaymentProvider = {
  id: "payme",
  displayName: "Payme Africa",
  supports: () => true,

  async initiate(p) {
    const reference = newReference(p.orderNumber);
    return p.method === "card" ? hostedCardCheckout(p, reference) : collectMobileMoney(p, reference);
  },

  async parseWebhook({ headers, rawBody }) {
    const { webhookSecret } = cfg();
    const signature = headers.get("x-middleware-signature") ?? "";
    const timestamp = headers.get("x-timestamp") ?? "";
    if (!signature || !timestamp) return null;
    const expected = hmacSha256(webhookSecret, rawBody + timestamp, "base64");
    if (!safeEqual(signature, expected)) return null;

    const body = JSON.parse(rawBody) as Record<string, unknown>;
    const reference = String(body.reference ?? "");
    return {
      reference,
      // our reference is "<orderNumber>-<suffix>"
      orderNumber: reference ? reference.replace(/-[0-9A-F]{6}$/, "") : undefined,
      status: mapStatus(body.payment_status, body.result),
      amount: body.amount != null && body.amount !== "" ? Number(body.amount) : undefined,
      raw: body,
    };
  },

  async queryStatus(reference) {
    const now = Date.now();
    if (now - (lastQuery.get(reference) ?? 0) < 30_000) return null;
    lastQuery.set(reference, now);
    if (lastQuery.size > 5000) lastQuery.clear();

    const { http, json } = await call("/query", { reference });
    if (http < 200 || http >= 300) return null;
    return {
      reference,
      orderNumber: reference.replace(/-[0-9A-F]{6}$/, ""),
      status: mapStatus(json.payment_status),
      amount: json.amount != null ? Number(json.amount) : undefined,
      raw: json,
    };
  },
};
