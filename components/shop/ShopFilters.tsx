"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Category } from "@/lib/data/types";
import { cn } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { useI18n, useMoney } from "@/components/i18n/I18nProvider";

/** Bands are in TZS (prices are stored in TZS); labels follow the chosen currency. */
const PRICE_BANDS = [
  { min: "", max: "" },
  { min: "", max: "10000" },
  { min: "10000", max: "20000" },
  { min: "20000", max: "" },
];

export function ShopFilters({ categories, total }: { categories: Category[]; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const { t } = useI18n();
  const money = useMoney();
  const s = t.shop;
  const bandLabel = (b: (typeof PRICE_BANDS)[number]) =>
    !b.min && !b.max
      ? s.anyPrice
      : !b.min
        ? fmt(s.under, { amount: money(Number(b.max)) })
        : !b.max
          ? fmt(s.over, { amount: money(Number(b.min)) })
          : `${money(Number(b.min))} – ${money(Number(b.max))}`;

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    start(() => router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false }));
  };

  // debounce search
  useEffect(() => {
    const id = window.setTimeout(() => {
      if ((params.get("q") ?? "") !== q) set({ q });
    }, 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const category = params.get("category") ?? "";
  const min = params.get("min") ?? "";
  const max = params.get("max") ?? "";
  const sort = params.get("sort") ?? "featured";
  const band = PRICE_BANDS.findIndex((b) => b.min === min && b.max === max);
  const active = Boolean(category || min || max || params.get("q"));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{s.search}</span>
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={s.searchPlaceholder} className="field !rounded-full !ps-11" />
        </label>
        <div className="flex gap-3">
          <label className="relative flex-1 sm:flex-none">
            <span className="sr-only">{s.price}</span>
            <SlidersHorizontal className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <select
              className="field !rounded-full !ps-10 sm:w-52"
              value={band < 0 ? 0 : band}
              onChange={(e) => {
                const b = PRICE_BANDS[Number(e.target.value)];
                set({ min: b.min, max: b.max });
              }}
            >
              {PRICE_BANDS.map((b, i) => (
                <option key={i} value={i}>
                  {bandLabel(b)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex-1 sm:flex-none">
            <span className="sr-only">{s.sortBy}</span>
            <select className="field !rounded-full sm:w-44" value={sort} onChange={(e) => set({ sort: e.target.value === "featured" ? "" : e.target.value })}>
              <option value="featured">{s.sort.featured}</option>
              <option value="price-asc">{s.sort.priceAsc}</option>
              <option value="price-desc">{s.sort.priceDesc}</option>
              <option value="newest">{s.sort.newest}</option>
            </select>
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={s.category}>
        {[{ slug: "", name: s.all }, ...categories].map((c) => (
          <button
            key={c.slug || "all"}
            type="button"
            onClick={() => set({ category: c.slug })}
            aria-pressed={category === c.slug}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition",
              category === c.slug ? "border-forest bg-forest text-white" : "border-line bg-white text-forest-deep hover:border-leaf-400",
            )}
          >
            {c.name}
          </button>
        ))}
        {active && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              start(() => router.replace(pathname, { scroll: false }));
            }}
            className="inline-flex items-center gap-1 px-3 py-2 text-sm text-muted hover:text-forest-deep"
          >
            <X className="size-4" aria-hidden /> {s.clear}
          </button>
        )}
        <span className={cn("ms-auto text-sm text-muted transition-opacity", pending && "opacity-50")} aria-live="polite">
          {total === 1 ? s.productCountOne : fmt(s.productCount, { count: total })}
        </span>
      </div>
    </div>
  );
}
