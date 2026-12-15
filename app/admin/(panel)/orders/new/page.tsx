import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/data";
import { getShippingSettings } from "@/lib/shipping-store";
import { ManualOrderForm, type PickableProduct } from "@/components/admin/ManualOrderForm";

export const metadata = { title: "New order" };

export default async function NewOrderPage() {
  await requireAdmin();
  const [list, shipping] = await Promise.all([db().listProducts({ includeInactive: true }), getShippingSettings()]);
  const products: PickableProduct[] = list
    .filter((p) => p.variants.length)
    .map((p) => ({ id: p.id, name: p.active ? p.name : `${p.name} (hidden)`, variants: p.variants.map((v) => ({ id: v.id, label: v.label, price: v.price, stock: v.stock })) }));
  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="text-sm text-muted hover:text-forest-deep">
        ← All orders
      </Link>
      <div>
        <h1 className="font-display text-4xl text-forest-deep">New order</h1>
        <p className="mt-1 text-sm text-muted">Record a sale made by phone, WhatsApp, in person or through an export deal. It appears with the website orders and can be tracked by the customer.</p>
      </div>
      <ManualOrderForm products={products} shipping={shipping} />
    </div>
  );
}
