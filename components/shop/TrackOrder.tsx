"use client";

import { useState, type FormEvent } from "react";
import { Check, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/format";
import { fmt } from "@/lib/i18n/config";
import { Price, useI18n } from "@/components/i18n/I18nProvider";

type Result = {
  number: string;
  status: string;
  created_at: string;
  updated_at: string;
  total: number;
  delivery_region: string;
  items: { name: string; variant: string; quantity: number }[];
};

const STEPS = ["pending", "paid", "processing", "shipped", "delivered"] as const;

export function TrackOrder() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const { t: d, lang, intl } = useI18n();
  const t = d.track;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: fd.get("number"), phone: fd.get("phone") }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(lang === "en" ? json.error : d.common.genericError);
        setResult(null);
      } else setResult(json);
    } catch {
      setError(d.common.networkError);
    }
    setLoading(false);
  }

  const idx = result ? STEPS.findIndex((s) => s === result.status) : -1;
  const cancelled = result && (result.status === "cancelled" || result.status === "failed");

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="card-soft grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-8">
        <div>
          <label htmlFor="t-number" className="label">
            {t.number}
          </label>
          <input id="t-number" name="number" required placeholder="EMA-7K3P9QX" className="field uppercase" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="t-phone" className="label">
            {d.common.phone}
          </label>
          <input id="t-phone" name="phone" type="tel" required placeholder="0754 123 456" className="field" autoComplete="tel" />
        </div>
        <button className="btn btn-primary h-[2.875rem]" disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />} {t.track}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-700 sm:col-span-3">
            {error}
          </p>
        )}
      </form>

      {result && (
        <div className="card-soft p-6 sm:p-8" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl text-forest-deep">{result.number}</h2>
            <p className="text-sm text-muted">
              {fmt(t.placed, { date: new Date(result.created_at).toLocaleDateString(intl, { day: "numeric", month: "short", year: "numeric" }) })} · <Price tzs={result.total} />
            </p>
          </div>
          {cancelled ? (
            <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">{fmt(t.cancelled, { status: t.status[result.status as keyof typeof t.status] ?? result.status })}</p>
          ) : (
            <ol className="mt-8 grid grid-cols-5 gap-2">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-col items-center text-center">
                  <span className={cn("grid size-10 place-items-center rounded-full border-2 text-sm font-semibold", i <= idx ? "border-forest bg-forest text-white" : "border-line bg-white text-muted")}>
                    {i <= idx ? <Check className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={cn("mt-2 text-xs sm:text-sm", i <= idx ? "font-semibold text-forest-deep" : "text-muted")}>{t.status[s]}</span>
                  <span className="sr-only">{i <= idx ? t.done : t.upcoming}</span>
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-8 space-y-1 border-t border-line pt-4 text-sm">
            {result.items.map((i) => (
              <li key={i.name + i.variant}>
                {i.quantity} × {i.name} <span className="text-muted">({i.variant})</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">{fmt(t.deliveringTo, { region: result.delivery_region })}</p>
        </div>
      )}
    </div>
  );
}
