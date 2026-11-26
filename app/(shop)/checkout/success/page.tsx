import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, Package } from "lucide-react";
import { getOrderForCustomer, refreshPaymentStatus } from "@/lib/orders";
import { formatTZS } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/types";
import { ClearCart, PendingRefresher } from "@/components/shop/OrderClientBits";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ order?: string; t?: string }> }) {
  const { order: number = "", t = "" } = await searchParams;
  let order = number && t ? await getOrderForCustomer(number, t) : null;
  if (order) order = await refreshPaymentStatus(order);

  if (!order) {
    return (
      <section className="pb-24 pt-36">
        <div className="container-ema max-w-xl text-center">
          <h1 className="display text-4xl">Order not found</h1>
          <p className="mt-3 text-muted">Check the link, or track your order with its number and phone.</p>
          <Link href="/orders/track" className="btn btn-primary mt-6">
            Track an order
          </Link>
        </div>
      </section>
    );
  }

  const paid = ["paid", "processing", "shipped", "delivered"].includes(order.status);
  return (
    <section className="pb-[var(--ema-section-y)] pt-32 sm:pt-40">
      {paid && <ClearCart />}
      {order.status === "pending" && <PendingRefresher />}
      <div className="container-ema max-w-3xl">
        <div className="text-center">
          {paid ? <CheckCircle2 className="mx-auto size-16 text-leaf" aria-hidden /> : <Clock className="mx-auto size-16 text-gold" aria-hidden />}
          <h1 className="display mt-5 text-4xl sm:text-5xl">{paid ? "Asante! Your order is confirmed." : order.status === "failed" ? "Payment not completed" : "Waiting for payment…"}</h1>
          <p className="mt-4 text-lg text-muted">
            Order <span className="font-semibold text-forest-deep">{order.number}</span>
            {paid ? " — we've received your payment and are preparing your order." : order.status === "failed" ? " — the payment was not completed. You can try again from your cart." : " — approve the prompt on your phone. This page updates automatically."}
          </p>
        </div>

        <div className="card-soft mt-10 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-2xl text-forest-deep">
            <Package className="size-5 text-leaf-600" aria-hidden /> Order details
          </h2>
          <ul className="mt-4 divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <span>
                  {i.quantity} × {i.product_name} <span className="text-muted">({i.variant_label})</span>
                </span>
                <span className="font-medium">{formatTZS(i.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Delivery to</dt>
              <dd>
                {order.delivery_address}, {order.delivery_region}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Payment</dt>
              <dd>{PAYMENT_METHOD_LABELS[order.payment_method]}</dd>
            </div>
            <div>
              <dt className="text-muted">Delivery fee</dt>
              <dd>{order.delivery_fee ? formatTZS(order.delivery_fee) : "Free"}</dd>
            </div>
            <div>
              <dt className="text-muted">Total</dt>
              <dd className="text-lg font-semibold text-forest-deep">{formatTZS(order.total)}</dd>
            </div>
          </dl>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/orders/track" className="btn btn-primary">
            Track your order
          </Link>
          <Link href={order.status === "failed" ? "/checkout" : "/shop"} className="btn btn-ghost">
            {order.status === "failed" ? "Try again" : "Continue shopping"}
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-muted">Keep your order number. We&apos;ll also send updates by SMS to {order.customer_phone}.</p>
      </div>
    </section>
  );
}
