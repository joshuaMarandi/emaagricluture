import "server-only";
import { randomBytes } from "crypto";
import type { z } from "zod";
import { db } from "@/lib/data";
import type { Order, OrderStatus, OrderWithItems } from "@/lib/data/types";
import { countryName, HOME_COUNTRY, shippingFee } from "@/lib/shipping";
import { getShippingSettings } from "@/lib/shipping-store";
import { getProvider, providerFor, PaymentError, type WebhookEvent } from "@/lib/payments";
import { notify } from "@/lib/notifications";
import { site } from "@/lib/site";
import type { checkoutSchema, manualOrderSchema } from "@/lib/validation";

export class CheckoutError extends Error {
  constructor(
    message: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
  }
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
function orderNumber() {
  const bytes = randomBytes(7);
  return "EMA-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Allowed order status transitions (admin + payment events). */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled", "failed"],
  failed: ["pending", "paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

/**
 * Place an order. Prices, stock and delivery are always computed here from the
 * database — the client only sends variant ids and quantities.
 */
export async function placeOrder(input: z.output<typeof checkoutSchema>) {
  const data = db();
  const ids = [...new Set(input.items.map((i) => i.variantId))];
  const variants = await data.getVariants(ids);

  const problems: Record<string, string> = {};
  const lines = input.items.map((item) => {
    const v = variants.find((x) => x.id === item.variantId);
    if (!v || !v.product?.active) {
      problems[item.variantId] = "This item is no longer available.";
      return null;
    }
    if (v.stock < item.quantity) {
      problems[item.variantId] = v.stock === 0 ? `${v.product.name} (${v.label}) is out of stock.` : `Only ${v.stock} × ${v.product.name} (${v.label}) left.`;
      return null;
    }
    return {
      product_id: v.product.id,
      variant_id: v.id,
      product_name: v.product.name,
      variant_label: v.label,
      unit_price: v.price,
      quantity: item.quantity,
      line_total: v.price * item.quantity,
    };
  });
  if (Object.keys(problems).length) throw new CheckoutError("Some items in your cart need attention.", problems);

  const items = lines.filter((l): l is NonNullable<typeof l> => l !== null);
  const subtotal = items.reduce((n, i) => n + i.line_total, 0);
  const fee = shippingFee(await getShippingSettings(), input.delivery, subtotal);
  if (fee === null) throw new CheckoutError("We don't deliver to this destination yet.");
  const total = subtotal + fee;
  const region = destinationLabel(input.delivery);

  const provider = providerFor(input.payment.method, input.payment.gateway);
  if (!provider.supports(input.payment.method)) throw new CheckoutError("This payment method isn't available right now.");

  const number = orderNumber();
  const trackingToken = randomBytes(16).toString("hex");
  const payPhone = input.payment.method === "card" ? input.customer.phone : input.payment.phone || input.customer.phone;

  const order = await data.createOrder({
    number,
    tracking_token: trackingToken,
    customer_name: input.customer.name,
    customer_phone: input.customer.phone,
    customer_email: input.customer.email,
    delivery_region: region,
    delivery_address: input.delivery.address,
    notes: input.delivery.notes,
    status: "pending",
    payment_method: input.payment.method,
    payment_provider: provider.id,
    subtotal,
    delivery_fee: fee,
    total,
    currency: "TZS",
    items,
    customer: {
      name: input.customer.name,
      phone: input.customer.phone,
      email: input.customer.email,
      region,
      address: input.delivery.address,
    },
  });

  try {
    const result = await provider.initiate({
      orderNumber: number,
      amount: total,
      currency: "TZS",
      method: input.payment.method,
      customer: { name: input.customer.name, phone: payPhone, email: input.customer.email },
      billing: { region, address: input.delivery.address },
      description: `EMA Agriculture order ${number}`,
      returnUrl: `${site.url}/checkout/success?order=${number}&t=${trackingToken}`,
      cancelUrl: `${site.url}/checkout?cancelled=${number}`,
      webhookUrl: `${site.url}/api/payments/webhook/${provider.id}`,
    });
    await data.createPayment({
      order_id: order.id,
      provider: provider.id,
      method: input.payment.method,
      reference: result.reference,
      amount: total,
      currency: "TZS",
      status: result.status === "succeeded" ? "succeeded" : result.status === "failed" ? "failed" : "pending",
      raw: result.raw,
    });
    if (result.status === "succeeded") await markPaid(order);
    await notify({ type: "order.created", order });
    return {
      number,
      token: trackingToken,
      redirectUrl: result.redirectUrl,
      instructions: result.instructions,
      simulatorUrl: provider.id === "mock" ? (result.raw as { simulatorUrl?: string }).simulatorUrl : undefined,
    };
  } catch (e) {
    console.error("[checkout] payment initiation failed", e);
    await data.updateOrderStatus(order.id, "failed");
    throw new CheckoutError(e instanceof PaymentError ? e.userMessage : "We couldn't start the payment. Please try again.");
  }
}

/** "Morogoro" for Tanzania; "Nairobi, Kenya" abroad. */
export function destinationLabel(d: { country: string; region: string; city: string }) {
  return d.country === HOME_COUNTRY ? d.region : `${d.city}, ${countryName(d.country, "en")}`;
}

/**
 * Record an order taken outside the website (phone, WhatsApp, walk-in, export).
 * Catalogue items are priced from the database; custom lines use the price typed
 * by the admin. No payment is initiated — the admin states how it was/will be paid.
 */
export async function createManualOrder(input: z.output<typeof manualOrderSchema>) {
  const data = db();
  const variantIds = input.items.flatMap((i) => (i.kind === "variant" ? [i.variantId] : []));
  const variants = variantIds.length ? await data.getVariants([...new Set(variantIds)]) : [];

  const items = input.items.map((item) => {
    if (item.kind === "custom") {
      return {
        product_id: null,
        variant_id: null,
        product_name: item.name,
        variant_label: item.label || "—",
        unit_price: item.unitPrice,
        quantity: item.quantity,
        line_total: item.unitPrice * item.quantity,
      };
    }
    const v = variants.find((x) => x.id === item.variantId);
    if (!v) throw new CheckoutError("A selected product no longer exists. Refresh and try again.");
    return {
      product_id: v.product.id,
      variant_id: v.id,
      product_name: v.product.name,
      variant_label: v.label,
      unit_price: v.price,
      quantity: item.quantity,
      line_total: v.price * item.quantity,
    };
  });

  const subtotal = items.reduce((n, i) => n + i.line_total, 0);
  const fee = input.deliveryFee ?? shippingFee(await getShippingSettings(), input.delivery, subtotal);
  if (fee === null) throw new CheckoutError("No shipping price is set for this destination — type a delivery fee.");
  const region = destinationLabel(input.delivery);
  const paid = input.status !== "pending";

  const order = await data.createOrder({
    number: orderNumber(),
    tracking_token: randomBytes(16).toString("hex"),
    customer_name: input.customer.name,
    customer_phone: input.customer.phone,
    customer_email: input.customer.email,
    delivery_region: region,
    delivery_address: input.delivery.address,
    notes: input.delivery.notes,
    status: input.status,
    payment_method: input.payment.method,
    payment_provider: "manual",
    subtotal,
    delivery_fee: fee,
    total: subtotal + fee,
    currency: "TZS",
    channel: input.channel,
    items,
    customer: { name: input.customer.name, phone: input.customer.phone, email: input.customer.email, region, address: input.delivery.address },
  });

  // keep the books straight: a payment row, marked received if the order is already paid
  await data.createPayment({
    order_id: order.id,
    provider: "manual",
    method: input.payment.method,
    reference: input.payment.reference || `MANUAL-${order.number}`,
    amount: order.total,
    currency: "TZS",
    status: paid ? "succeeded" : "pending",
    raw: { recordedBy: "admin", channel: input.channel },
  });
  if (input.commitStock && paid) await data.commitStock(order.id);
  await notify({ type: "order.created", order });
  return order;
}

async function markPaid(order: Order) {
  const data = db();
  if (order.status !== "pending" && order.status !== "failed") return;
  await data.updateOrderStatus(order.id, "paid");
  await data.commitStock(order.id);
  await notify({ type: "order.paid", order: { ...order, status: "paid" } });
}

/** Apply a verified payment event (webhook or status query). Idempotent. */
export async function applyPaymentEvent(providerId: string, event: WebhookEvent) {
  const data = db();
  let payment = event.reference ? await data.getPaymentByReference(providerId, event.reference) : null;
  if (!payment && event.orderNumber) {
    const o = await data.getOrderByNumber(event.orderNumber);
    if (o) payment = (await data.listPaymentsForOrder(o.id)).filter((p) => p.provider === providerId).at(-1) ?? null;
  }
  if (!payment) return { ok: false as const, reason: "payment not found" };

  const order = await data.getOrderById(payment.order_id);
  if (!order) return { ok: false as const, reason: "order not found" };

  if (payment.status === "succeeded") return { ok: true as const, order, duplicate: true };

  if (event.status === "succeeded" && event.amount != null && Math.round(event.amount) !== payment.amount) {
    console.error(`[payments] amount mismatch for ${order.number}: expected ${payment.amount}, got ${event.amount}`);
    await data.updatePayment(payment.id, { status: "failed", raw: event.raw });
    return { ok: false as const, reason: "amount mismatch" };
  }

  if (event.status === "succeeded") {
    await data.updatePayment(payment.id, { status: "succeeded", raw: event.raw });
    await markPaid(order);
  } else if (event.status === "failed") {
    await data.updatePayment(payment.id, { status: "failed", raw: event.raw });
    if (order.status === "pending") await data.updateOrderStatus(order.id, "failed");
  }
  return { ok: true as const, order: await data.getOrderById(order.id) };
}

/** Public, token-checked order lookup used by the confirmation page / polling. */
export async function getOrderForCustomer(number: string, token: string): Promise<OrderWithItems | null> {
  const order = await db().getOrderByNumber(number);
  if (!order || order.tracking_token.length !== token.length) return null;
  const { safeEqual } = await import("@/lib/payments/crypto");
  return safeEqual(order.tracking_token, token) ? order : null;
}

/** Ask the gateway directly if a webhook is late (polling fallback). */
export async function refreshPaymentStatus(order: OrderWithItems) {
  if (order.status !== "pending") return order;
  const provider = getProvider(order.payment_provider);
  if (!provider?.queryStatus) return order;
  const payments = await db().listPaymentsForOrder(order.id);
  const last = payments.at(-1);
  if (!last || Date.now() - Date.parse(last.created_at) < 15_000) return order;
  const ev = await provider.queryStatus(last.reference).catch(() => null);
  if (ev && ev.status !== "pending") await applyPaymentEvent(provider.id, ev);
  return (await db().getOrderById(order.id)) ?? order;
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  const data = db();
  const order = await data.getOrderById(orderId);
  if (!order) throw new Error("Order not found");
  if (!NEXT_STATUSES[order.status].includes(status)) throw new Error(`Cannot move an order from ${order.status} to ${status}`);
  if (status === "paid") return markPaid(order);
  await data.updateOrderStatus(orderId, status);
  await notify({ type: "order.status_changed", order: { ...order, status } });
}
