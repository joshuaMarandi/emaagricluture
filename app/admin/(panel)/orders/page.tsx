import Link from "next/link";
import { db } from "@/lib/data";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/data/types";
import { cn, formatTZS } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/types";
import { StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = ORDER_STATUSES.find((s) => s === sp.status) as OrderStatus | undefined;
  const orders = await db().listOrders({ status, q: sp.q?.slice(0, 80) });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl text-forest-deep">Orders</h1>
          <Link href="/admin/orders/new" className="btn btn-primary !min-h-10 !px-4 text-sm">
            + New order
          </Link>
        </div>
        <form className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <label className="sr-only" htmlFor="q">
            Search orders
          </label>
          <input id="q" name="q" defaultValue={sp.q} placeholder="Order #, name, phone, email" className="field !min-h-10 w-64 !py-2" />
          <button className="btn btn-ghost !min-h-10 !px-4 text-sm">Search</button>
        </form>
      </div>
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {[undefined, ...ORDER_STATUSES].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/orders?status=${s}` : "/admin/orders"}
            className={cn("rounded-full border px-3 py-1.5 text-sm capitalize", s === status ? "border-forest bg-forest text-white" : "border-line bg-white hover:border-leaf-300")}
          >
            {s ?? "All"}
          </Link>
        ))}
      </nav>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-soft">
        <table className="w-full min-w-[46rem] text-sm">
          <thead className="bg-mist/60 text-left text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Region</th>
              <th className="px-4 py-3 font-semibold">Payment</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-mist/40">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-forest hover:underline">
                    {o.number}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted">{new Date(o.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="px-4 py-3">
                  {o.customer_name}
                  <span className="block text-xs text-muted">{o.customer_phone}</span>
                </td>
                <td className="px-4 py-3">{o.delivery_region}</td>
                <td className="px-4 py-3">
                  {PAYMENT_METHOD_LABELS[o.payment_method] ?? o.payment_method}
                  {o.channel && o.channel !== "website" && <span className="block text-xs capitalize text-muted">via {o.channel.replace("_", "-")}</span>}
                </td>
                <td className="px-4 py-3 font-semibold">{formatTZS(o.total)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted">
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
