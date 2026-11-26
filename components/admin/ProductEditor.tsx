"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveProductAction } from "@/app/admin/actions";
import type { Category, ProductVariant, ProductWithDetails } from "@/lib/data/types";
import { Card, FormMessage, SubmitButton } from "./ui";

const ARTS = ["cashew", "coffee", "avocado", "spices", "tea", "vanilla", "dried-mango", "honey", "generic"];

type VariantRow = Pick<ProductVariant, "id" | "label" | "weight_grams" | "price" | "stock" | "sku">;

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");

/** Temporary id for unsaved rows; the server replaces "new-*" ids with UUIDs. */
let seq = 0;
const newId = () => `new-${Date.now().toString(36)}-${seq++}`;

export function ProductEditor({ categories, product }: { categories: Category[]; product?: ProductWithDetails }) {
  const [state, action] = useActionState(saveProductAction, undefined);
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.map(({ id, label, weight_grams, price, stock, sku }) => ({ id, label, weight_grams, price, stock, sku })) ?? [
      { id: "new-initial", label: "250 g", weight_grams: 250, price: 0, stock: 0, sku: null },
    ],
  );

  const update = (i: number, patch: Partial<VariantRow>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  return (
    <form action={action} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      <Card title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="p-name">
              Name
            </label>
            <input
              id="p-name"
              name="name"
              required
              className="field"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
            />
          </div>
          <div>
            <label className="label" htmlFor="p-slug">
              URL slug
            </label>
            <input
              id="p-slug"
              name="slug"
              required
              className="field"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="p-short">
              Short description <span className="font-normal text-muted">(cards & SEO, ~160 chars)</span>
            </label>
            <input id="p-short" name="short_description" className="field" defaultValue={product?.short_description} maxLength={240} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="p-desc">
              Full description
            </label>
            <textarea id="p-desc" name="description" rows={6} className="field" defaultValue={product?.description} />
          </div>
          <div>
            <label className="label" htmlFor="p-cat">
              Category
            </label>
            <select id="p-cat" name="category_id" className="field" defaultValue={product?.category_id ?? ""}>
              <option value="">— None —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-origin">
              Origin
            </label>
            <input id="p-origin" name="origin" className="field" defaultValue={product?.origin ?? ""} placeholder="e.g. Morogoro, Tanzania" />
          </div>
          <div>
            <label className="label" htmlFor="p-badge">
              Badge
            </label>
            <input id="p-badge" name="badge" className="field" defaultValue={product?.badge ?? ""} placeholder="e.g. New, Bestseller" />
          </div>
          <div>
            <label className="label" htmlFor="p-art">
              Placeholder artwork <span className="font-normal text-muted">(used until photos are added)</span>
            </label>
            <select id="p-art" name="art" className="field" defaultValue={product?.art ?? "generic"}>
              {ARTS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-6 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="size-4 accent-[var(--ema-forest)]" /> Active (visible in shop)
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} className="size-4 accent-[var(--ema-forest)]" /> Featured on home page
            </label>
          </div>
        </div>
      </Card>

      <Card
        title="Sizes, prices & stock"
        actions={
          <button
            type="button"
            onClick={() => setVariants((vs) => [...vs, { id: newId(), label: "", weight_grams: null, price: 0, stock: 0, sku: null }])}
            className="btn btn-ghost !min-h-9 !px-3 text-sm"
          >
            <Plus className="size-4" aria-hidden /> Add size
          </button>
        }
      >
        <div className="space-y-3">
          <div className="hidden grid-cols-[1.2fr_0.8fr_1fr_0.7fr_1fr_auto] gap-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted sm:grid">
            <span>Label</span>
            <span>Grams</span>
            <span>Price (TZS)</span>
            <span>Stock</span>
            <span>SKU</span>
            <span className="w-9" />
          </div>
          {variants.map((v, i) => (
            <div key={v.id} className="grid grid-cols-2 gap-2 rounded-xl border border-line p-2 sm:grid-cols-[1.2fr_0.8fr_1fr_0.7fr_1fr_auto] sm:border-0 sm:p-0">
              <input aria-label="Label" className="field !min-h-10 !py-2" value={v.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="250 g" />
              <input
                aria-label="Weight in grams"
                type="number"
                min={0}
                className="field !min-h-10 !py-2"
                value={v.weight_grams ?? ""}
                onChange={(e) => update(i, { weight_grams: e.target.value === "" ? null : Number(e.target.value) })}
              />
              <input aria-label="Price in TZS" type="number" min={0} step={1} className="field !min-h-10 !py-2" value={v.price} onChange={(e) => update(i, { price: Number(e.target.value) })} />
              <input aria-label="Stock" type="number" min={0} step={1} className="field !min-h-10 !py-2" value={v.stock} onChange={(e) => update(i, { stock: Number(e.target.value) })} />
              <input aria-label="SKU" className="field !min-h-10 !py-2" value={v.sku ?? ""} onChange={(e) => update(i, { sku: e.target.value || null })} />
              <button
                type="button"
                onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))}
                disabled={variants.length === 1}
                className="grid size-10 place-items-center rounded-xl text-muted hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                aria-label={`Remove ${v.label || "size"}`}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{product ? "Save changes" : "Create product"}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
