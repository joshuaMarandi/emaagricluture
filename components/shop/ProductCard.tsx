"use client";

import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Price, useI18n } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/config";
import type { ProductWithDetails } from "@/lib/data/types";
import { OrganicBadge } from "./OrganicBadge";
import { ProductArt } from "./ProductArt";

export function ProductMedia({ product, sizes, priority }: { product: ProductWithDetails; sizes: string; priority?: boolean }) {
  const { t } = useI18n();
  const img = product.images[0];
  if (img) {
    return <Image src={img.url} alt={img.alt || product.name} fill sizes={sizes} priority={priority} className="object-cover" />;
  }
  return <ProductArt art={product.art} name={product.name} label={fmt(t.product.packaging, { name: product.name })} className="h-full w-full" />;
}

export function ProductCard({ product, priority }: { product: ProductWithDetails; priority?: boolean }) {
  const { t } = useI18n();
  const prices = product.variants.map((v) => v.price);
  const from = prices.length ? Math.min(...prices) : 0;
  const inStock = product.variants.some((v) => v.stock > 0);
  return (
    <Link
      href={`/shop/${product.slug}`}
      className="group card-soft flex h-full flex-col overflow-hidden !rounded-[1.5rem] transition-transform duration-500 hover:-translate-y-1"
    >
      <div className="relative aspect-square overflow-hidden bg-mist">
        <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]">
          <ProductMedia product={product} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" priority={priority} />
        </div>
        <div className="absolute start-3 top-3 flex flex-wrap gap-2">
          <OrganicBadge label={t.organic.badge} className="!bg-white/90 shadow-sm backdrop-blur" />
          {product.badge && (
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-forest-deep shadow-sm backdrop-blur">{product.badge}</span>
          )}
          {!inStock && <span className="rounded-full bg-charcoal/85 px-3 py-1 text-xs font-semibold text-white">{t.shop.soldOut}</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {product.category && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf-700">{product.category.name}</p>}
        <h3 className="mt-1.5 font-display text-xl leading-snug text-forest-deep">{product.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{product.short_description}</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <p className="text-sm text-muted">
            {product.variants.length > 1 && <span>{t.shop.from} </span>}
            <Price tzs={from} className="text-lg font-semibold text-ink" />
          </p>
          <span className="grid size-10 place-items-center rounded-full bg-leaf-100 text-forest transition-colors group-hover:bg-forest group-hover:text-white rtl:-scale-x-100" aria-hidden>
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
