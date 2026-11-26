import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/data";
import { formatTZS } from "@/lib/format";
import { ProductArt } from "@/components/shop/ProductArt";

export const metadata = { title: "Products" };

export default async function ProductsAdmin() {
  const products = await db().listProducts({ includeInactive: true, sort: "newest" });
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-forest-deep">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary !min-h-10 !px-4 text-sm">
          <Plus className="size-4" aria-hidden /> New product
        </Link>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-soft">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-mist/60 text-left text-xs uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Variants · price · stock</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-mist/40">
                <td className="px-4 py-3">
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-mist">
                      {p.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0].url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <ProductArt art={p.art} name={p.name} className="h-full w-full" />
                      )}
                    </span>
                    <span className="font-semibold text-forest hover:underline">{p.name}</span>
                  </Link>
                </td>
                <td className="px-4 py-3">{p.category?.name ?? "—"}</td>
                <td className="px-4 py-3">
                  <ul className="space-y-0.5">
                    {p.variants.map((v) => (
                      <li key={v.id} className={v.stock === 0 ? "text-red-700" : v.stock <= 10 ? "text-soil" : ""}>
                        {v.label} · {formatTZS(v.price)} · <span className="font-semibold">{v.stock}</span> in stock
                      </li>
                    ))}
                  </ul>
                </td>
                <td className="px-4 py-3">
                  <span className={p.active ? "text-leaf-700" : "text-muted"}>{p.active ? "Active" : "Hidden"}</span>
                  {p.featured && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs">Featured</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
