"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import type { ProductWithDetails } from "@/lib/data/types";
import { cn, formatTZS } from "@/lib/format";

export function AddToCart({ product }: { product: ProductWithDetails }) {
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);
  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) return null;
  const soldOut = variant.stock <= 0;

  return (
    <div>
      <fieldset>
        <legend className="label">Size</legend>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((v) => (
            <label
              key={v.id}
              className={cn(
                "cursor-pointer rounded-2xl border px-4 py-3 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold",
                v.id === variantId ? "border-forest bg-forest text-white shadow-lift" : "border-line bg-white hover:border-leaf-400",
                v.stock <= 0 && "opacity-50",
              )}
            >
              <input
                type="radio"
                name="variant"
                value={v.id}
                checked={v.id === variantId}
                onChange={() => {
                  setVariantId(v.id);
                  setQty(1);
                }}
                className="sr-only"
              />
              <span className="font-semibold">{v.label}</span>
              <span className={cn("ml-2", v.id === variantId ? "text-white/80" : "text-muted")}>{formatTZS(v.price)}</span>
              {v.stock <= 0 && <span className="ml-2 text-xs">(sold out)</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="mt-6 font-display text-4xl text-forest-deep">{formatTZS(variant.price * qty)}</p>
      <p className={cn("mt-1 text-sm", soldOut ? "text-red-700" : variant.stock <= 10 ? "text-soil" : "text-leaf-700")} aria-live="polite">
        {soldOut ? "Out of stock" : variant.stock <= 10 ? `Only ${variant.stock} left` : "In stock — ships from Morogoro"}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-full border border-line bg-white" role="group" aria-label="Quantity">
          <button type="button" className="grid size-12 place-items-center disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
            <Minus className="size-4" aria-hidden />
          </button>
          <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            className="grid size-12 place-items-center disabled:opacity-30"
            onClick={() => setQty((q) => Math.min(variant.stock, q + 1))}
            disabled={qty >= variant.stock}
            aria-label="Increase quantity"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => {
            add(
              {
                productId: product.id,
                variantId: variant.id,
                slug: product.slug,
                name: product.name,
                variantLabel: variant.label,
                unitPrice: variant.price,
                image: product.images[0]?.url ?? null,
                maxQuantity: variant.stock,
              },
              qty,
            );
            setAdded(true);
            window.setTimeout(() => setAdded(false), 1800);
          }}
          className="btn btn-primary h-12 flex-1 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-8"
        >
          {added ? <Check className="size-4" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
          {soldOut ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}
