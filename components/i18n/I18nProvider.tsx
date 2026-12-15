"use client";

import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { Dictionary } from "@/content/en";
import { intlLocale, localePath, type Locale } from "@/lib/i18n/config";
import type { ShippingSettings } from "@/lib/shipping";
import { baseCurrency, convertFromTZS, CURRENCY_STORAGE_KEY, formatMoney, isCurrency, type Currency, type Rates } from "@/lib/currency";

type Ctx = { lang: Locale; t: Dictionary; rates: Rates; shipping: ShippingSettings };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({
  lang,
  dict,
  rates,
  shipping,
  children,
}: {
  lang: Locale;
  dict: Dictionary;
  rates: Rates;
  shipping: ShippingSettings;
  children: ReactNode;
}) {
  return <I18nContext.Provider value={{ lang, t: dict, rates, shipping }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  const { lang } = ctx;
  const href = useCallback((path: string) => localePath(lang, path), [lang]);
  return { ...ctx, href, intl: intlLocale[lang] };
}

/* ---------- currency (persisted per browser) ---------- */

const listeners = new Set<() => void>();
function readCurrency(): Currency {
  try {
    const v = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return isCurrency(v) ? v : baseCurrency;
  } catch {
    return baseCurrency;
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === CURRENCY_STORAGE_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
export function setCurrency(c: Currency) {
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, c);
  } catch {
    /* private mode */
  }
  listeners.forEach((l) => l());
}

/** Selected display currency. Renders TZS on the server and during hydration. */
export function useCurrency(): Currency {
  return useSyncExternalStore(subscribe, readCurrency, () => baseCurrency);
}

/** Formats a TZS amount in the visitor's chosen currency. */
export function useMoney() {
  const { rates, intl } = useI18n();
  const currency = useCurrency();
  return useCallback(
    (tzs: number, as: Currency = currency) => formatMoney(convertFromTZS(tzs, as, rates), as, intl),
    [currency, rates, intl],
  );
}

/** A price stored in TZS, shown in the selected currency. */
export function Price({ tzs, className }: { tzs: number; className?: string }) {
  const money = useMoney();
  const currency = useCurrency();
  return (
    <span className={className} title={currency === baseCurrency ? undefined : money(tzs, baseCurrency)}>
      {money(tzs)}
    </span>
  );
}
