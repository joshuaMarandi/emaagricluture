import type { PaymentMethod } from "@/lib/data/types";

export type { PaymentMethod };

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  mpesa: "M-Pesa",
  tigopesa: "Mixx by Yas (Tigo Pesa)",
  airtelmoney: "Airtel Money",
  halopesa: "Halopesa",
  card: "Visa / Mastercard",
  cash: "Cash",
  bank_transfer: "Bank transfer",
};

export const MOBILE_MONEY: PaymentMethod[] = ["mpesa", "tigopesa", "airtelmoney", "halopesa"];

export type InitiateParams = {
  orderNumber: string;
  amount: number; // whole TZS
  currency: "TZS";
  method: PaymentMethod;
  customer: { name: string; phone: string; email: string | null };
  /** delivery details, reused as billing info by card processors that require it */
  billing?: { region?: string; address?: string; postcode?: string };
  description: string;
  /** where the customer returns after a hosted (card) checkout */
  returnUrl: string;
  cancelUrl: string;
  /** our webhook endpoint for this provider */
  webhookUrl: string;
};

export type InitiateResult = {
  /** provider's transaction / order reference — stored and used to match webhooks */
  reference: string;
  status: "pending" | "succeeded" | "failed";
  /** hosted checkout page (cards) — the browser is sent here */
  redirectUrl?: string;
  /** shown to the customer while waiting (e.g. "Approve the prompt on your phone") */
  instructions?: string;
  raw: unknown;
};

export type WebhookEvent = {
  reference: string;
  orderNumber?: string;
  status: "succeeded" | "failed" | "pending";
  amount?: number;
  raw: unknown;
};

export type WebhookRequest = {
  headers: Headers;
  rawBody: string;
};

/**
 * Implement this interface to add a payment gateway.
 * Register the implementation in lib/payments/index.ts and select it with PAYMENT_PROVIDER.
 */
export interface PaymentProvider {
  readonly id: string;
  readonly displayName: string;
  supports(method: PaymentMethod): boolean;
  initiate(params: InitiateParams): Promise<InitiateResult>;
  /** Verify signature/authenticity and normalise the payload. Return null to reject. */
  parseWebhook(req: WebhookRequest): Promise<WebhookEvent | null>;
  /** Optional server-side status check (used by polling as a fallback when webhooks are delayed). */
  queryStatus?(reference: string): Promise<WebhookEvent | null>;
}

export class PaymentError extends Error {
  constructor(
    message: string,
    public readonly userMessage = "We couldn't start the payment. Please try again or choose another method.",
  ) {
    super(message);
  }
}
