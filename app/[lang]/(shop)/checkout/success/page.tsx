import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { CheckCircle2, Clock, Package } from "lucide-react";
import { getOrderForCustomer, refreshPaymentStatus } from "@/lib/orders";
import { fmt, getDictionary, langOf } from "@/lib/i18n";
import { Price } from "@/components/i18n/I18nProvider";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/types";
import { ClearCart, PendingRefresher } from "@/components/shop/OrderClientBits";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout/success">): Promise<Metadata> {
  return { title: getDictionary(await langOf(params)).meta.success, robots: { index: false } };
}
export const dynamic = "force-dynamic";

export default async function SuccessPage({ params, searchParams }: PageProps<"/[lang]/checkout/success">) {
  const d = getDictionary(await langOf(params));
  const s = d.success;
  const sp = await searchParams;
  const number = typeof sp.order === "string" ? sp.order : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  let order = number && t ? await getOrderForCustomer(number, t) : null;
  if (order) order = await refreshPaymentStatus(order);

  if (!order) {
    return (
      <section className="pb-24 pt-36">
        <div className="container-ema max-w-xl text-center">
          <h1 className="display text-4xl">{s.notFound}</h1>
          <p className="mt-3 text-muted">{s.notFoundBody}</p>
          <Link href="/orders/track" className="btn btn-primary mt-6">
            {s.trackAn}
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
          <h1 className="display mt-5 text-4xl sm:text-5xl">{paid ? s.paidTitle : order.status === "failed" ? s.failedTitle : s.pendingTitle}</h1>
          <p className="mt-4 text-lg text-muted">
            {s.order} <span className="font-semibold text-forest-deep">{order.number}</span>
            {paid ? s.paidBody : order.status === "failed" ? s.failedBody : s.pendingBody}
          </p>
        </div>

        <div className="card-soft mt-10 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-2xl text-forest-deep">
            <Package className="size-5 text-leaf-600" aria-hidden /> {s.details}
          </h2>
          <ul className="mt-4 divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <span>
                  {i.quantity} × {i.product_name} <span className="text-muted">({i.variant_label})</span>
                </span>
                <Price tzs={i.line_total} className="font-medium" />
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">{s.deliveryTo}</dt>
              <dd>
                {order.delivery_address}, {order.delivery_region}
              </dd>
            </div>
            <div>
              <dt className="text-muted">{s.payment}</dt>
              <dd>{PAYMENT_METHOD_LABELS[order.payment_method]}</dd>
            </div>
            <div>
              <dt className="text-muted">{s.deliveryFee}</dt>
              <dd>{order.delivery_fee ? <Price tzs={order.delivery_fee} /> : d.common.free}</dd>
            </div>
            <div>
              <dt className="text-muted">{d.common.total}</dt>
              <dd className="text-lg font-semibold text-forest-deep">
                <Price tzs={order.total} />
              </dd>
            </div>
          </dl>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/orders/track" className="btn btn-primary">
            {s.trackYours}
          </Link>
          <Link href={order.status === "failed" ? "/checkout" : "/shop"} className="btn btn-ghost">
            {order.status === "failed" ? d.common.tryAgain : d.common.continueShopping}
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-muted">{fmt(s.keep, { phone: order.customer_phone })}</p>
      </div>
    </section>
  );
}
