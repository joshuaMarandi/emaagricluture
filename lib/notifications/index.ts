import "server-only";
import type { Order } from "@/lib/data/types";
import { formatTZS } from "@/lib/format";
import { site } from "@/lib/site";

/**
 * Notification hooks. Email/SMS are logged until you plug in a provider —
 * e.g. Resend/Postmark for email and Beem Africa / Africa's Talking for SMS.
 * Set NOTIFY_WEBHOOK_URL to also POST every event (Slack, Zapier, n8n…).
 */
export type NotificationEvent =
  | { type: "order.created"; order: Order }
  | { type: "order.paid"; order: Order }
  | { type: "order.status_changed"; order: Order }
  | { type: "inquiry.created"; kind: string; name: string; email: string }
  | { type: "signup.created"; name: string; program: string };

export async function sendEmail(to: string, subject: string, text: string) {
  // TODO: integrate an email provider (e.g. RESEND_API_KEY)
  console.info(`[email] to=${to} subject="${subject}"\n${text}`);
}

export async function sendSms(to: string, text: string) {
  // TODO: integrate an SMS provider (e.g. BEEM_API_KEY)
  console.info(`[sms] to=${to} ${text}`);
}

export async function notify(event: NotificationEvent) {
  try {
    switch (event.type) {
      case "order.paid": {
        const o = event.order;
        const msg = `EMA Agriculture: payment received for order ${o.number} (${formatTZS(o.total)}). We're preparing it now. Track it at ${site.url}/orders/track`;
        await sendSms(o.customer_phone, msg);
        if (o.customer_email) await sendEmail(o.customer_email, `Order ${o.number} confirmed`, msg);
        if (process.env.ORDERS_EMAIL) await sendEmail(process.env.ORDERS_EMAIL, `New paid order ${o.number}`, msg);
        break;
      }
      case "order.status_changed": {
        const o = event.order;
        await sendSms(o.customer_phone, `EMA Agriculture: your order ${o.number} is now ${o.status.toUpperCase()}.`);
        break;
      }
      case "inquiry.created":
        if (process.env.ORDERS_EMAIL) await sendEmail(process.env.ORDERS_EMAIL, `New ${event.kind} inquiry from ${event.name}`, event.email);
        break;
      default:
        break;
    }
    if (process.env.NOTIFY_WEBHOOK_URL) {
      await fetch(process.env.NOTIFY_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
    }
  } catch (e) {
    console.error("[notify] failed", e);
  }
}
