import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/data";
import { formatTZS } from "@/lib/format";
import { NEXT_STATUSES } from "@/lib/orders";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/types";
import { Card, StatusBadge } from "@/components/admin/ui";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await db().getOrderById(id);
  if (!order) notFound();
  const payments = await db().listPaymentsForOrder(order.id);

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="text-sm text-muted hover:text-forest-deep">
        ← All orders
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-display text-4xl text-forest-deep">{order.number}</h1>
        <StatusBadge status={order.status} />
        {order.channel && order.channel !== "website" && (
          <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold capitalize text-forest-deep">Manual · via {order.channel.replace("_", "-")}</span>
        )}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="divide-y divide-line text-sm">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-2.5">
                  <span>
                    {i.quantity} × {i.product_name} <span className="text-muted">({i.variant_label}) @ {formatTZS(i.unit_price)}</span>
                  </span>
                  <span className="font-semibold">{formatTZS(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatTZS(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{formatTZS(order.delivery_fee)}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatTZS(order.total)}</dd>
              </div>
            </dl>
          </Card>
          <Card title="Payments">
            {payments.length === 0 ? (
              <p className="text-sm text-muted">No payment attempts.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="rounded-xl border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        {p.provider} · {PAYMENT_METHOD_LABELS[p.method]} · {formatTZS(p.amount)}
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Ref {p.reference} · {new Date(p.updated_at).toLocaleString("en-GB")}
                    </p>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs text-forest">Raw payload</summary>
                      <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-mist p-2 text-[11px]">{JSON.stringify(p.raw, null, 2)}</pre>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Update status">
            <OrderStatusForm orderId={order.id} next={NEXT_STATUSES[order.status]} />
            <p className="mt-3 text-xs text-muted">Customers get an SMS on each change (once an SMS provider is connected).</p>
          </Card>
          <Card title="Customer">
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-muted">Name</dt>
                <dd className="font-medium">{order.customer_name}</dd>
              </div>
              <div>
                <dt className="text-muted">Phone</dt>
                <dd>
                  <a className="text-forest hover:underline" href={`tel:${order.customer_phone}`}>
                    {order.customer_phone}
                  </a>
                </dd>
              </div>
              {order.customer_email && (
                <div>
                  <dt className="text-muted">Email</dt>
                  <dd>
                    <a className="text-forest hover:underline" href={`mailto:${order.customer_email}`}>
                      {order.customer_email}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Delivery</dt>
                <dd>
                  {order.delivery_address}, {order.delivery_region}
                </dd>
              </div>
              {order.notes && (
                <div>
                  <dt className="text-muted">Notes</dt>
                  <dd>{order.notes}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Placed</dt>
                <dd>{new Date(order.created_at).toLocaleString("en-GB")}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
