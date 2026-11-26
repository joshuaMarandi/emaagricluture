import Link from "next/link";
import { AlertTriangle, Banknote, Inbox, ShoppingCart, Users } from "lucide-react";
import { db } from "@/lib/data";
import { formatTZS } from "@/lib/format";
import { Card, StatusBadge } from "@/components/admin/ui";
import { ORDER_STATUSES } from "@/lib/data/types";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const [stats, recent] = await Promise.all([db().stats(), db().listOrders({ limit: 8 })]);
  const maxStatus = Math.max(1, ...Object.values(stats.ordersByStatus));
  const tiles = [
    { label: "Revenue (paid orders)", value: formatTZS(stats.revenuePaid), icon: Banknote },
    { label: "Orders, last 30 days", value: String(stats.ordersLast30), icon: ShoppingCart },
    { label: "New inquiries", value: String(stats.newInquiries), icon: Inbox, href: "/admin/inquiries" },
    { label: "Education sign-ups", value: String(stats.signups), icon: Users, href: "/admin/signups" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-forest-deep">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <t.icon className="size-5 text-leaf-600" aria-hidden />
              <p className="mt-3 font-display text-3xl text-forest-deep">{t.value}</p>
              <p className="text-sm text-muted">{t.label}</p>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className="rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:border-leaf-300">
              {body}
            </Link>
          ) : (
            <div key={t.label} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              {body}
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-sm font-semibold text-forest">All orders →</Link>}>
          {recent.length === 0 ? (
            <p className="text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="py-2 pr-4 font-semibold">Order</th>
                    <th className="py-2 pr-4 font-semibold">Customer</th>
                    <th className="py-2 pr-4 font-semibold">Total</th>
                    <th className="py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-4">
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold text-forest hover:underline">
                          {o.number}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4">{o.customer_name}</td>
                      <td className="py-2.5 pr-4">{formatTZS(o.total)}</td>
                      <td className="py-2.5">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Orders by status">
            <ul className="space-y-2.5">
              {ORDER_STATUSES.map((s) => {
                const n = stats.ordersByStatus[s] ?? 0;
                return (
                  <li key={s} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-3 text-sm">
                    <span className="capitalize text-muted">{s}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-mist">
                      <span className="block h-full rounded-full bg-gradient-to-r from-leaf to-leaf-700" style={{ width: `${(n / maxStatus) * 100}%` }} />
                    </span>
                    <span className="text-right font-semibold tabular-nums">{n}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card title="Top products">
            {stats.topProducts.length === 0 ? (
              <p className="text-sm text-muted">No paid orders yet.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {stats.topProducts.map((p) => (
                  <li key={p.name} className="flex justify-between gap-3">
                    <span>
                      {p.name} <span className="text-muted">× {p.quantity}</span>
                    </span>
                    <span className="font-semibold">{formatTZS(p.revenue)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          {stats.lowStock.length > 0 && (
            <Card title="Low stock">
              <ul className="space-y-2 text-sm">
                {stats.lowStock.map((l) => (
                  <li key={l.product + l.variant} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <AlertTriangle className={l.stock === 0 ? "size-4 text-red-600" : "size-4 text-gold"} aria-hidden />
                      {l.product} <span className="text-muted">({l.variant})</span>
                    </span>
                    <span className="font-semibold tabular-nums">{l.stock}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
