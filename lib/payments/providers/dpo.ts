import "server-only";
import { randomBytes } from "crypto";
import type { InitiateParams, PaymentProvider, WebhookEvent } from "../types";
import { PaymentError } from "../types";

/**
 * DPO PAY (Direct Pay Online / 3G Direct Pay) adapter — cards (Visa, Mastercard, …)
 * on DPO's hosted payment page. API v6, XML over HTTPS.
 *
 *  1. createToken  → TransToken; the customer is sent to payv2.php?ID=<TransToken>
 *  2. DPO returns the customer to RedirectURL (?TransactionToken=…&CompanyRef=…)
 *  3. verifyToken  → Result 000 = paid. We never trust the redirect or a push
 *     notification by itself: every status comes from a verifyToken call to DPO.
 *
 * Env:
 *   DPO_COMPANY_TOKEN   (required, from DPO)
 *   DPO_SERVICE_TYPE    (required, the numeric service type DPO assigns to your account)
 *   DPO_SANDBOX=true    (uses secure1.sandbox.directpay.online)
 *   DPO_API_URL / DPO_PAY_URL (optional overrides)
 */
const LIVE = { api: "https://secure.3gdirectpay.com/API/v6/", pay: "https://secure.3gdirectpay.com/payv2.php" };
const SANDBOX = { api: "https://secure1.sandbox.directpay.online/API/v6/", pay: "https://secure1.sandbox.directpay.online/payv2.php" };

function cfg() {
  const companyToken = process.env.DPO_COMPANY_TOKEN;
  const serviceType = process.env.DPO_SERVICE_TYPE;
  if (!companyToken || !serviceType) throw new PaymentError("DPO_COMPANY_TOKEN / DPO_SERVICE_TYPE missing");
  const base = process.env.DPO_SANDBOX === "true" || process.env.DPO_SANDBOX === "1" ? SANDBOX : LIVE;
  return { companyToken, serviceType, api: process.env.DPO_API_URL || base.api, pay: process.env.DPO_PAY_URL || base.pay };
}

const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
/** Read one element's text from DPO's flat XML responses. */
const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</${name}>`, "i"));
  return m ? m[1].trim() : undefined;
};

async function call(body: string) {
  const { api } = cfg();
  const res = await fetch(api, {
    method: "POST",
    headers: { "Content-Type": "application/xml", "Cache-Control": "no-cache" },
    body: `<?xml version="1.0" encoding="utf-8"?>${body}`,
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  const xml = await res.text();
  if (!res.ok) throw new PaymentError(`DPO HTTP ${res.status}: ${xml.slice(0, 200)}`);
  return xml;
}

/** "2026/12/16 14:05" in East Africa Time. */
function serviceDate() {
  const d = new Date(Date.now() + 3 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  const first = parts.shift() || "Customer";
  return { first, last: parts.join(" ") || first };
}

/** Verify-token result codes → our status. */
function mapResult(code: string | undefined): WebhookEvent["status"] {
  if (code === "000") return "succeeded"; // transaction paid
  if (code === "900" || code === "001" || code === "002" || code === "003" || code === "005" || code === "007") return "pending"; // not paid yet / authorised / pending
  if (code === "901" || code === "903" || code === "904" || code === "902") return "failed"; // declined / expired / cancelled / data mismatch
  return "pending";
}

async function verify(token: string): Promise<WebhookEvent> {
  const { companyToken } = cfg();
  const xml = await call(
    `<API3G><CompanyToken>${esc(companyToken)}</CompanyToken><Request>verifyToken</Request><TransactionToken>${esc(token)}</TransactionToken></API3G>`,
  );
  const result = tag(xml, "Result");
  const amount = tag(xml, "TransactionAmount");
  const currency = tag(xml, "TransactionCurrency");
  const status = mapResult(result);
  return {
    reference: token,
    orderNumber: tag(xml, "CompanyRef")?.replace(/-[0-9A-F]{6}$/, ""),
    status,
    // only compare the amount when DPO reports it in TZS
    amount: status === "succeeded" && amount && (!currency || currency.toUpperCase() === "TZS") ? Number(amount.replace(/,/g, "")) : undefined,
    raw: { result, explanation: tag(xml, "ResultExplanation"), approval: tag(xml, "TransactionApproval"), currency, amount },
  };
}

export const dpoProvider: PaymentProvider = {
  id: "dpo",
  displayName: "DPO Pay",
  supports: (method) => method === "card",

  async initiate(p: InitiateParams) {
    const { companyToken, serviceType, pay } = cfg();
    const companyRef = `${p.orderNumber}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const { first, last } = splitName(p.customer.name);
    const phone = p.customer.phone.replace(/\D/g, "");
    const tzPhone = phone.startsWith("255") ? phone.slice(3) : phone.startsWith("0") ? phone.slice(1) : null;
    const xml = await call(
      "<API3G>" +
        `<CompanyToken>${esc(companyToken)}</CompanyToken>` +
        "<Request>createToken</Request>" +
        "<Transaction>" +
        `<PaymentAmount>${Math.round(p.amount)}</PaymentAmount>` +
        `<PaymentCurrency>${p.currency}</PaymentCurrency>` +
        `<CompanyRef>${esc(companyRef)}</CompanyRef>` +
        `<RedirectURL>${esc(p.returnUrl)}</RedirectURL>` +
        `<BackURL>${esc(p.cancelUrl)}</BackURL>` +
        "<CompanyRefUnique>1</CompanyRefUnique>" +
        "<PTL>60</PTL>" +
        "<PTLtype>minutes</PTLtype>" +
        `<customerFirstName>${esc(first)}</customerFirstName>` +
        `<customerLastName>${esc(last)}</customerLastName>` +
        (p.customer.email ? `<customerEmail>${esc(p.customer.email)}</customerEmail>` : "") +
        (tzPhone ? `<customerDialCode>TZ</customerDialCode><customerPhone>${esc(tzPhone)}</customerPhone>` : "") +
        "</Transaction>" +
        "<Services><Service>" +
        `<ServiceType>${esc(serviceType)}</ServiceType>` +
        `<ServiceDescription>${esc(p.description)}</ServiceDescription>` +
        `<ServiceDate>${serviceDate()}</ServiceDate>` +
        "</Service></Services>" +
        "</API3G>",
    );
    const result = tag(xml, "Result");
    const token = tag(xml, "TransToken");
    if (result !== "000" || !token) {
      throw new PaymentError(`DPO createToken failed: ${result} ${tag(xml, "ResultExplanation") ?? ""}`, "Card payment is not available right now. Please try mobile money or another card option.");
    }
    return {
      reference: token,
      status: "pending",
      redirectUrl: `${pay}?ID=${encodeURIComponent(token)}`,
      raw: { result, transRef: tag(xml, "TransRef"), companyRef },
    };
  },

  /**
   * DPO's server-to-server notification (or a forwarded redirect) only tells us
   * WHICH transaction changed; the status itself is fetched from DPO with verifyToken,
   * so a forged call cannot mark an order paid.
   */
  async parseWebhook({ rawBody }) {
    const token =
      tag(rawBody, "TransactionToken") ??
      tag(rawBody, "TransToken") ??
      new URLSearchParams(rawBody).get("TransactionToken") ??
      (() => {
        try {
          return (JSON.parse(rawBody) as { TransactionToken?: string }).TransactionToken;
        } catch {
          return undefined;
        }
      })();
    if (!token || !/^[A-Za-z0-9-]{8,64}$/.test(token)) return null;
    return verify(token);
  },

  queryStatus: (reference) => verify(reference),
};
