"use client";

import { useState, type FormEvent } from "react";
import { Check, Loader2, Search } from "lucide-react";
import { cn, formatTZS } from "@/lib/format";

type Result = {
  number: string;
  status: string;
  created_at: string;
  updated_at: string;
  total: number;
  delivery_region: string;
  items: { name: string; variant: string; quantity: number }[];
};

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "paid", label: "Paid" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export function TrackOrder() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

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
        setError(json.error);
        setResult(null);
      } else setResult(json);
    } catch {
      setError("Network error — please try again.");
    }
    setLoading(false);
  }

  const idx = result ? STEPS.findIndex((s) => s.key === result.status) : -1;
  const cancelled = result && (result.status === "cancelled" || result.status === "failed");

  return (
    <div className="space-y-8">
      <form onSubmit={onSubmit} className="card-soft grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-8">
        <div>
          <label htmlFor="t-number" className="label">
            Order number
          </label>
          <input id="t-number" name="number" required placeholder="EMA-7K3P9QX" className="field uppercase" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="t-phone" className="label">
            Phone
          </label>
          <input id="t-phone" name="phone" type="tel" required placeholder="0754 123 456" className="field" autoComplete="tel" />
        </div>
        <button className="btn btn-primary h-[2.875rem]" disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />} Track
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
              Placed {new Date(result.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {formatTZS(result.total)}
            </p>
          </div>
          {cancelled ? (
            <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">This order is {result.status}. Contact us if you need help.</p>
          ) : (
            <ol className="mt-8 grid grid-cols-5 gap-2">
              {STEPS.map((s, i) => (
                <li key={s.key} className="flex flex-col items-center text-center">
                  <span className={cn("grid size-10 place-items-center rounded-full border-2 text-sm font-semibold", i <= idx ? "border-forest bg-forest text-white" : "border-line bg-white text-muted")}>
                    {i <= idx ? <Check className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={cn("mt-2 text-xs sm:text-sm", i <= idx ? "font-semibold text-forest-deep" : "text-muted")}>{s.label}</span>
                  <span className="sr-only">{i <= idx ? "(done)" : "(upcoming)"}</span>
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
          <p className="mt-3 text-sm text-muted">Delivering to {result.delivery_region}</p>
        </div>
      )}
    </div>
  );
}
