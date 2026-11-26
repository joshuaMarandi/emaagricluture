import "server-only";
import type { PaymentProvider, WebhookEvent } from "../types";
import { PaymentError } from "../types";
import { hmacSha256, safeEqual, toMsisdn } from "../crypto";

/**
 * SELCOM (Tanzania) — Checkout API adapter.
 *
 * Flow:  create-order-minimal  →  (mobile money) wallet-payment push  →  webhook.
 * Cards: redirect the buyer to the returned payment_gateway_url.
 *
 * Env:  SELCOM_API_KEY, SELCOM_API_SECRET, SELCOM_VENDOR, SELCOM_BASE_URL (optional)
 *
 * ⚠ Field names and result codes follow Selcom's public Checkout API docs at the
 * time of writing. Confirm them against the docs Selcom gives you with your
 * merchant account (sandbox first) before going live.
 */
const BASE = () => process.env.SELCOM_BASE_URL || "https://apigw.selcommobile.com/v1";

function cfg() {
  const apiKey = process.env.SELCOM_API_KEY;
  const apiSecret = process.env.SELCOM_API_SECRET;
  const vendor = process.env.SELCOM_VENDOR;
  if (!apiKey || !apiSecret || !vendor) throw new PaymentError("Selcom env vars missing");
  return { apiKey, apiSecret, vendor };
}

/** Selcom signs "timestamp=…&field=value&…" for the fields listed in Signed-Fields. */
function signedHeaders(body: Record<string, string | number>, apiKey: string, apiSecret: string) {
  const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");
  const fields = Object.keys(body);
  const data = [`timestamp=${timestamp}`, ...fields.map((f) => `${f}=${body[f]}`)].join("&");
  return {
    "Content-Type": "application/json",
    Authorization: `SELCOM ${Buffer.from(apiKey).toString("base64")}`,
    "Digest-Method": "HS256",
    Digest: hmacSha256(apiSecret, data, "base64"),
    Timestamp: timestamp,
    "Signed-Fields": fields.join(","),
  };
}

async function call(path: string, body: Record<string, string | number>, method: "POST" | "GET" = "POST") {
  const { apiKey, apiSecret } = cfg();
  const url = new URL(BASE() + path);
  if (method === "GET") Object.entries(body).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const res = await fetch(url, {
    method,
    headers: signedHeaders(body, apiKey, apiSecret),
    body: method === "POST" ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new PaymentError(`Selcom ${path} HTTP ${res.status}: ${JSON.stringify(json)}`);
  return json;
}

function mapStatus(paymentStatus: unknown, resultcode: unknown): WebhookEvent["status"] {
  const s = String(paymentStatus ?? "").toUpperCase();
  if (s === "COMPLETED" || s === "SUCCESS") return "succeeded";
  if (["CANCELLED", "REJECTED", "FAILED", "USERCANCELED"].includes(s)) return "failed";
  if (resultcode && resultcode !== "000" && resultcode !== "111") return "failed";
  return "pending";
}

export const selcomProvider: PaymentProvider = {
  id: "selcom",
  displayName: "Selcom",
  supports: () => true,

  async initiate(p) {
    const { vendor } = cfg();
    const order = await call("/checkout/create-order-minimal", {
      vendor,
      order_id: p.orderNumber,
      buyer_email: p.customer.email || "orders@emaagriculture.co.tz",
      buyer_name: p.customer.name,
      buyer_phone: toMsisdn(p.customer.phone),
      amount: p.amount,
      currency: p.currency,
      webhook: Buffer.from(p.webhookUrl).toString("base64"),
      redirect_url: Buffer.from(p.returnUrl).toString("base64"),
      cancel_url: Buffer.from(p.cancelUrl).toString("base64"),
      buyer_remarks: p.description.slice(0, 100),
      merchant_remarks: "EMA web shop",
      no_of_items: 1,
    });
    if (order.resultcode !== "000") throw new PaymentError(`Selcom create-order failed: ${JSON.stringify(order)}`);
    const data = (order.data as Array<Record<string, string>> | undefined)?.[0] ?? {};

    if (p.method === "card") {
      const gw = data.payment_gateway_url ? Buffer.from(data.payment_gateway_url, "base64").toString("utf8") : undefined;
      if (!gw) throw new PaymentError("Selcom did not return a gateway URL");
      return { reference: p.orderNumber, status: "pending", redirectUrl: gw, raw: order };
    }

    // Mobile money: trigger the USSD push on the customer's phone
    const push = await call("/checkout/wallet-payment", {
      transid: `${p.orderNumber}-${Date.now()}`,
      order_id: p.orderNumber,
      msisdn: toMsisdn(p.customer.phone),
    });
    const ok = push.resultcode === "000" || push.resultcode === "111";
    if (!ok) throw new PaymentError(`Selcom wallet push failed: ${JSON.stringify(push)}`);
    return {
      reference: p.orderNumber,
      status: "pending",
      instructions: "Check your phone and enter your PIN to approve the payment.",
      raw: { order, push },
    };
  },

  async parseWebhook({ headers, rawBody }) {
    const { apiSecret } = cfg();
    const body = JSON.parse(rawBody) as Record<string, string>;
    const signedFields = (headers.get("signed-fields") ?? "").split(",").filter(Boolean);
    const timestamp = headers.get("timestamp") ?? "";
    const digest = headers.get("digest") ?? "";
    const data = [`timestamp=${timestamp}`, ...signedFields.map((f) => `${f}=${body[f]}`)].join("&");
    if (!digest || !safeEqual(digest, hmacSha256(apiSecret, data, "base64"))) return null;
    return {
      reference: body.order_id,
      orderNumber: body.order_id,
      status: mapStatus(body.payment_status, body.resultcode),
      amount: body.amount ? Number(body.amount) : undefined,
      raw: body,
    };
  },

  async queryStatus(reference) {
    const res = await call("/checkout/order-status", { order_id: reference }, "GET");
    const row = (res.data as Array<Record<string, string>> | undefined)?.[0];
    if (!row) return null;
    return { reference, orderNumber: reference, status: mapStatus(row.payment_status, res.resultcode), raw: res };
  },
};
