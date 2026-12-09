"use client";

import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Price, useI18n } from "@/components/i18n/I18nProvider";
import { rich } from "@/components/i18n/T";
import { fmt } from "@/lib/i18n/config";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { useHydrated } from "@/lib/use-hydrated";

export default function CartPage() {
  const { items, setQty, remove } = useCart();
  const mounted = useHydrated();
  const subtotal = cartSubtotal(items);
  const toFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const { t: d } = useI18n();
  const t = d.cart;

  return (
    <section className="pb-[var(--ema-section-y)] pt-28 sm:pt-36">
      <div className="container-ema">
        <h1 className="display text-5xl sm:text-6xl">{t.title}</h1>
        {!mounted ? (
          <div className="mt-10 h-40 animate-pulse rounded-3xl bg-mist" />
        ) : items.length === 0 ? (
          <div className="card-soft mt-10 p-12 text-center">
            <ShoppingBag className="mx-auto size-10 text-leaf" aria-hidden />
            <p className="mt-4 text-lg text-muted">{d.common.cartEmpty}</p>
            <Link href="/shop" className="btn btn-primary mt-6">
              {d.common.browseProducts}
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.variantId} className="card-soft flex gap-4 p-4 sm:p-5">
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-mist sm:size-28">
                    {item.image ? <Image src={item.image} alt="" fill sizes="112px" className="object-cover" /> : <div className="grid h-full place-items-center font-display text-leaf-600">EMA</div>}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link href={`/shop/${item.slug}`} className="font-display text-xl text-forest-deep hover:underline">
                          {item.name}
                        </Link>
                        <p className="text-sm text-muted">
                          {item.variantLabel} · <Price tzs={item.unitPrice} />
                        </p>
                      </div>
                      <button onClick={() => remove(item.variantId)} className="p-1 text-muted hover:text-red-700" aria-label={fmt(t.remove, { name: item.name })}>
                        <Trash2 className="size-5" aria-hidden />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-line bg-white">
                        <button className="grid size-10 place-items-center" onClick={() => setQty(item.variantId, item.quantity - 1)} aria-label={fmt(t.decrease, { name: item.name })}>
                          <Minus className="size-4" aria-hidden />
                        </button>
                        <span className="w-8 text-center font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          className="grid size-10 place-items-center disabled:opacity-30"
                          onClick={() => setQty(item.variantId, item.quantity + 1)}
                          disabled={item.quantity >= item.maxQuantity}
                          aria-label={fmt(t.increase, { name: item.name })}
                        >
                          <Plus className="size-4" aria-hidden />
                        </button>
                      </div>
                      <p className="text-lg font-semibold">
                        <Price tzs={item.unitPrice * item.quantity} />
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <aside className="glass h-fit rounded-[2rem] p-6 sm:p-8 lg:sticky lg:top-28">
              <h2 className="font-display text-2xl text-forest-deep">{t.summary}</h2>
              <dl className="mt-6 space-y-3">
                <div className="flex justify-between">
                  <dt className="text-muted">{d.common.subtotal}</dt>
                  <dd className="font-semibold">
                    <Price tzs={subtotal} />
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">{d.common.delivery}</dt>
                  <dd className="text-sm text-muted">{toFree === 0 ? d.common.free : t.atCheckout}</dd>
                </div>
              </dl>
              {toFree > 0 && (
                <div className="mt-5">
                  <p className="text-sm text-muted">
                    {rich(t.addMore, { amount: <Price tzs={toFree} className="font-semibold text-forest-deep" /> })}
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-leaf-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-leaf to-gold" style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }} />
                  </div>
                </div>
              )}
              <Link href="/checkout" className="btn btn-primary mt-6 w-full">
                {d.common.checkout} <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/shop" className="btn btn-ghost mt-2 w-full">
                {d.common.continueShopping}
              </Link>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
