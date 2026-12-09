"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, Globe } from "lucide-react";
import { cn } from "@/lib/format";
import { LOCALE_COOKIE, localeNames, localePath, locales, stripLocale, type Locale } from "@/lib/i18n/config";
import { currencies, currencyLabels } from "@/lib/currency";
import { setCurrency, useCurrency, useI18n } from "./I18nProvider";

function rememberLocale(l: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

/** Language + currency picker (header and mobile menu). */
export function LocaleSwitcher({ className, inline = false }: { className?: string; inline?: boolean }) {
  const { lang, t } = useI18n();
  const currency = useCurrency();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const switchTo = (l: Locale) => {
    rememberLocale(l);
    if (l === lang) return setOpen(false);
    window.location.assign(localePath(l, stripLocale(pathname)) + window.location.search + window.location.hash);
  };

  const panel = (
    <div className="grid gap-5 sm:grid-cols-2">
      <fieldset>
        <legend className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-leaf-700">{t.common.language}</legend>
        <ul className="grid gap-1">
          {locales.map((l) => (
            <li key={l}>
              <button
                type="button"
                lang={l}
                onClick={() => switchTo(l)}
                aria-pressed={l === lang}
                className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start text-sm", l === lang ? "bg-leaf-100 font-semibold text-forest-deep" : "hover:bg-mist")}
              >
                {localeNames[l]}
                {l === lang && <Check className="size-4 text-forest" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-leaf-700">{t.common.currency}</legend>
        <ul className="grid gap-1">
          {currencies.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => setCurrency(c)}
                aria-pressed={c === currency}
                className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start text-sm", c === currency ? "bg-leaf-100 font-semibold text-forest-deep" : "hover:bg-mist")}
              >
                <span>
                  <span className="inline-block w-9 font-semibold">{currencyLabels[c].symbol}</span>
                  {c}
                </span>
                {c === currency && <Check className="size-4 text-forest" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 px-1 text-[0.7rem] leading-snug text-muted">{t.common.currencyNote}</p>
      </fieldset>
    </div>
  );

  if (inline) return <div className={cn("rounded-[1.5rem] bg-white/70 p-4", className)}>{panel}</div>;

  return (
    <div ref={box} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${t.common.language} / ${t.common.currency}`}
        className="flex h-11 items-center gap-1.5 rounded-full bg-white/80 px-3.5 text-sm font-semibold text-forest-deep shadow-soft transition hover:bg-white"
      >
        <Globe className="size-4" aria-hidden />
        <span className="uppercase">{lang}</span>
        <span className="text-ink/40" aria-hidden>
          ·
        </span>
        <span>{currency}</span>
      </button>
      {open && (
        <div role="dialog" aria-label={`${t.common.language} / ${t.common.currency}`} className="glass !bg-cream/95 absolute end-0 top-full z-50 mt-2 w-[22rem] max-w-[calc(100vw-1.5rem)] rounded-[1.5rem] p-4 shadow-lift">
          {panel}
        </div>
      )}
    </div>
  );
}
