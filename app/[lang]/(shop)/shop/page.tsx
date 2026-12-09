import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/ui/PageHero";
import { ProductCard } from "@/components/shop/ProductCard";
import { ShopFilters } from "@/components/shop/ShopFilters";
import { db, safeRead } from "@/lib/data";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { getDictionary, langOf } from "@/lib/i18n";
import { Price } from "@/components/i18n/I18nProvider";
import { rich } from "@/components/i18n/T";

export async function generateMetadata({ params }: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.shop;
  return { title: t.title, description: t.description };
}

type SP = { category?: string; q?: string; min?: string; max?: string; sort?: string };

export default async function ShopPage({ params, searchParams }: PageProps<"/[lang]/shop">) {
  const t = getDictionary(await langOf(params)).shop;
  const sp = (await searchParams) as SP;
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  const sort = (["featured", "price-asc", "price-desc", "newest"] as const).find((s) => s === sp.sort) ?? "featured";
  const [categories, products] = await Promise.all([
    safeRead("categories", () => db().listCategories(), []),
    safeRead("products", () => db().listProducts({ category: sp.category, q: sp.q?.slice(0, 80), minPrice: num(sp.min), maxPrice: num(sp.max), sort }), []),
  ]);

  return (
    <>
      <PageHero
        eyebrow={t.eyebrow}
        title={t.title}
        intro={rich(t.intro, { amount: <Price tzs={FREE_DELIVERY_THRESHOLD} /> })}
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
              <p className="font-display text-2xl text-forest-deep">{t.noMatch}</p>
              <p className="mt-2 text-muted">{t.tryAnother}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
