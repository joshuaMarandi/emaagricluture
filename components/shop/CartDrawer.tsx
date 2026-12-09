"use client";

import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Price, useI18n } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/config";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart, cartSubtotal } from "@/lib/cart-store";

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove } = useCart();
  const subtotal = cartSubtotal(items);
  const { t: d, lang } = useI18n();
  const t = d.cart;
  const from = lang === "ar" ? "-100%" : "100%";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[60] bg-forest-deep/30 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t.drawerLabel}
            className="fixed inset-y-0 end-0 z-[61] flex w-full max-w-md flex-col bg-cream shadow-2xl"
            initial={{ x: from }}
            animate={{ x: 0 }}
            exit={{ x: from }}
            transition={{ type: "spring", stiffness: 320, damping: 36 }}
            data-lenis-prevent
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-2xl text-forest-deep">{t.title}</h2>
              <button
                onClick={() => setOpen(false)}
                className="grid size-10 place-items-center rounded-full hover:bg-mist"
                aria-label={t.closeCart}
                autoFocus
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="grid flex-1 place-items-center p-8 text-center">
                <div>
                  <ShoppingBag className="mx-auto size-10 text-leaf" aria-hidden />
                  <p className="mt-4 text-muted">{d.common.cartEmpty}</p>
                  <Link href="/shop" onClick={() => setOpen(false)} className="btn btn-primary mt-6">
                    {d.common.browseProducts}
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto p-5">
                  {items.map((item) => (
                    <li key={item.variantId} className="card-soft flex gap-3 p-3">
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-mist">
                        {item.image && (
                          <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link
                          href={`/shop/${item.slug}`}
                          onClick={() => setOpen(false)}
                          className="truncate font-semibold text-forest-deep"
                        >
                          {item.name}
                        </Link>
                        <span className="text-sm text-muted">{item.variantLabel}</span>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          <div className="flex items-center rounded-full border border-line bg-white">
                            <button
                              className="grid size-8 place-items-center"
                              onClick={() => setQty(item.variantId, item.quantity - 1)}
                              aria-label={fmt(t.decrease, { name: item.name })}
                            >
                              <Minus className="size-3.5" aria-hidden />
                            </button>
                            <span className="w-7 text-center text-sm font-semibold" aria-live="polite">
                              {item.quantity}
                            </span>
                            <button
                              className="grid size-8 place-items-center disabled:opacity-30"
                              onClick={() => setQty(item.variantId, item.quantity + 1)}
                              disabled={item.quantity >= item.maxQuantity}
                              aria-label={fmt(t.increase, { name: item.name })}
                            >
                              <Plus className="size-3.5" aria-hidden />
                            </button>
                          </div>
                          <Price tzs={item.unitPrice * item.quantity} className="font-semibold" />
                        </div>
                      </div>
                      <button
                        onClick={() => remove(item.variantId)}
                        className="self-start p-1 text-muted hover:text-red-700"
                        aria-label={fmt(t.remove, { name: item.name })}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-line bg-white p-5">
                  <div className="flex items-center justify-between text-lg">
                    <span className="text-muted">{d.common.subtotal}</span>
                    <Price tzs={subtotal} className="font-semibold text-forest-deep" />
                  </div>
                  <p className="mt-1 text-xs text-muted">{t.deliveryNote}</p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-primary mt-4 w-full">
                    {d.common.checkout}
                  </Link>
                  <Link href="/cart" onClick={() => setOpen(false)} className="btn btn-ghost mt-2 w-full">
                    {t.viewCart}
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
