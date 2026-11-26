import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/ui/PageHero";
import { ProductCard } from "@/components/shop/ProductCard";
import { ShopFilters } from "@/components/shop/ShopFilters";
import { db, safeRead } from "@/lib/data";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { formatTZS } from "@/lib/format";

export const metadata: Metadata = {
  title: "Shop Tanzanian cashews, coffee, vanilla, spices & more",
  description: "Buy EMA Agriculture's processed products online. Pay with M-Pesa, Tigo Pesa, Airtel Money, Halopesa or card. Delivery across Tanzania.",
};

type SP = { category?: string; q?: string; min?: string; max?: string; sort?: string };

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  const sort = (["featured", "price-asc", "price-desc", "newest"] as const).find((s) => s === sp.sort) ?? "featured";
  const [categories, products] = await Promise.all([
    safeRead("categories", () => db().listCategories(), []),
    safeRead("products", () => db().listProducts({ category: sp.category, q: sp.q?.slice(0, 80), minPrice: num(sp.min), maxPrice: num(sp.max), sort }), []),
  ]);

  return (
    <>
      <PageHero
        eyebrow="EMA Shop"
        title="From our farms to your table."
        intro={`Processed and packed in Tanzania. Pay securely with mobile money or card — free delivery on orders over ${formatTZS(FREE_DELIVERY_THRESHOLD)}.`}
      />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema">
          <Suspense>
            <ShopFilters categories={categories} total={products.length} />
          </Suspense>
          {products.length ? (
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 4} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="card-soft mt-8 p-12 text-center">
              <p className="font-display text-2xl text-forest-deep">No products match your filters.</p>
              <p className="mt-2 text-muted">Try another search or category.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
