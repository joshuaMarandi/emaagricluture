"use client";

import Link from "@/components/i18n/Link";
import { Price, useCurrency, useI18n, useMoney } from "@/components/i18n/I18nProvider";
import { rich } from "@/components/i18n/T";
import { fmt } from "@/lib/i18n/config";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CreditCard, ExternalLink, Loader2, Lock, Smartphone } from "lucide-react";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { TZ_REGIONS } from "@/lib/delivery";
import { countryName, HOME_COUNTRY, shippableCountries, shippingFee, shipsAbroad } from "@/lib/shipping";
import { cn } from "@/lib/format";
import type { PaymentMethod } from "@/lib/data/types";
import { useHydrated } from "@/lib/use-hydrated";

const METHODS: Array<{ id: PaymentMethod; label: string; hint: string; color: string; short: string }> = [
  { id: "mpesa", label: "M-Pesa", hint: "Vodacom", color: "#e60000", short: "M" },
  { id: "tigopesa", label: "Mixx by Yas", hint: "Tigo Pesa", color: "#0047ba", short: "Y" },
  { id: "airtelmoney", label: "Airtel Money", hint: "Airtel", color: "#ed1c24", short: "A" },
  { id: "halopesa", label: "Halopesa", hint: "Halotel", color: "#f57c00", short: "H" },
  { id: "card", label: "Card", hint: "Visa · Mastercard", color: "#173f0d", short: "" },
];

type Waiting = { number: string; token: string; instructions?: string; simulatorUrl?: string };

export function CheckoutForm({ mockMode, cardGateways }: { mockMode: boolean; cardGateways: { id: string; name: string }[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const items = useCart((s) => s.items);
  const mounted = useHydrated();
  const { t: d, lang, href, shipping, intl } = useI18n();
  const t = d.checkout;
  const money = useMoney();
  const currency = useCurrency();
  const [region, setRegion] = useState<string>("Dar es Salaam");
  const [country, setCountry] = useState<string>(HOME_COUNTRY);
  const [city, setCity] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  const [gateway, setGateway] = useState(cardGateways[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(params.get("cancelled") ? t.cancelled : null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const [payStatus, setPayStatus] = useState<"pending" | "failed">("pending");
  const errorRef = useRef<HTMLDivElement>(null);

  const subtotal = cartSubtotal(items);
  const abroad = country !== HOME_COUNTRY;
  const feeOrNull = shippingFee(shipping, { country, region }, subtotal);
  const fee = feeOrNull ?? 0;
  const total = subtotal + fee;
  const destination = abroad ? [city, countryName(country, intl)].filter(Boolean).join(", ") : region;
  const countries = shippableCountries(shipping)
    .map((c) => ({ code: c, name: countryName(c, intl) }))
    .sort((a, b) => (a.code === HOME_COUNTRY ? -1 : b.code === HOME_COUNTRY ? 1 : a.name.localeCompare(b.name, intl)));

  // poll payment status while waiting for the phone prompt
  useEffect(() => {
    if (!waiting) return;
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/orders/${waiting.number}?t=${waiting.token}`, { cache: "no-store" });
        const json = await res.json();
        if (json.status === "paid" || json.status === "processing") {
          stop = true;
          router.push(href(`/checkout/success?order=${waiting.number}&t=${waiting.token}`));
          return;
        }
        if (json.status === "failed" || json.status === "cancelled") setPayStatus("failed");
      } catch {
        /* keep polling */
      }
      if (!stop) window.setTimeout(tick, 3000);
    };
    const id = window.setTimeout(tick, 2500);
    return () => {
      stop = true;
      window.clearTimeout(id);
    };
  }, [waiting, router, href]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    setItemErrors({});
    const fd = new FormData(e.currentTarget);
    const payload = {
      items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      customer: { name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email") ?? "" },
      delivery: { country, region: abroad ? "" : region, city: abroad ? city : "", address: fd.get("address"), notes: fd.get("notes") ?? "" },
      payment: { method, phone: fd.get("payPhone") || fd.get("phone"), gateway: method === "card" ? gateway : undefined },
      website: fd.get("website") ?? "",
    };
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) {
        // server messages are English; other languages get translated generic text
        const en = lang === "en";
        setError(en ? (json.error ?? d.common.genericError) : d.common.genericError);
        setFieldErrors(en ? (json.fields ?? {}) : Object.fromEntries(Object.keys(json.fields ?? {}).map((k) => [k, d.common.fieldError])));
        setItemErrors(json.items ?? {});
        setSubmitting(false);
        requestAnimationFrame(() => errorRef.current?.focus());
        return;
      }
      if (json.redirectUrl) {
        window.location.href = json.redirectUrl;
        return;
      }
      setPayStatus("pending");
      setWaiting({ number: json.number, token: json.token, instructions: json.instructions, simulatorUrl: json.simulatorUrl });
      setSubmitting(false);
    } catch {
      setError(d.common.networkError);
      setSubmitting(false);
    }
  }

  if (!mounted) return <div className="mt-10 h-96 animate-pulse rounded-3xl bg-mist" />;

  if (!items.length && !waiting) {
    return (
      <div className="card-soft mt-10 p-12 text-center">
        <p className="text-lg text-muted">{d.common.cartEmpty}</p>
        <Link href="/shop" className="btn btn-primary mt-6">
          {d.common.browseProducts}
        </Link>
      </div>
    );
  }

  const fe = (k: string) => fieldErrors[k];

  return (
    <>
      <AnimatePresence>
        {waiting && (
          <motion.div
            className="fixed inset-0 z-[70] grid place-items-center bg-forest-deep/40 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pay-title"
          >
            <motion.div initial={{ y: 20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} className="w-full max-w-md rounded-[2rem] bg-cream p-8 text-center shadow-2xl">
              {payStatus === "pending" ? (
                <>
                  <div className="relative mx-auto grid size-20 place-items-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-leaf/30" />
                    <span className="relative grid size-20 place-items-center rounded-full bg-leaf-100 text-forest">
                      <Smartphone className="size-9" aria-hidden />
                    </span>
                  </div>
                  <h2 id="pay-title" className="display mt-6 text-3xl">
                    {t.approveTitle}
                  </h2>
                  <p className="mt-3 text-muted">{lang === "en" ? (waiting.instructions ?? t.approveBody) : t.approveBody}</p>
                  <p className="mt-4 text-sm">
                    {t.order} <span className="font-semibold">{waiting.number}</span> · {money(total, "TZS")}
                  </p>
                  <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted" aria-live="polite">
                    <Loader2 className="size-4 animate-spin" aria-hidden /> {t.waiting}
                  </p>
                  {waiting.simulatorUrl && (
                    <a href={waiting.simulatorUrl} target="_blank" rel="noopener" className="btn btn-gold mt-6 w-full">
                      {t.simulator} <ExternalLink className="size-4" aria-hidden />
                    </a>
                  )}
                </>
              ) : (
                <>
                  <AlertCircle className="mx-auto size-14 text-red-600" aria-hidden />
                  <h2 id="pay-title" className="display mt-4 text-3xl">
                    {t.failedTitle}
                  </h2>
                  <p className="mt-3 text-muted">{t.failedBody}</p>
                  <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => setWaiting(null)}>
                    {d.common.tryAgain}
                  </button>
                </>
              )}
              <button type="button" onClick={() => setWaiting(null)} className="mt-3 text-sm text-muted underline">
                {d.common.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={onSubmit} noValidate className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {error && (
            <div ref={errorRef} tabIndex={-1} role="alert" className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
              <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">{error}</p>
                {Object.values(itemErrors).map((m) => (
                  <p key={m} className="text-sm">
                    {m}
                  </p>
                ))}
              </div>
            </div>
          )}

          <fieldset className="card-soft p-6 sm:p-8">
            <legend className="float-left mb-6 font-display text-2xl text-forest-deep">{t.details}</legend>
            <div className="clear-both grid gap-5 sm:grid-cols-2">
              <Input name="name" label={t.fullName} autoComplete="name" required error={fe("customer.name")} />
              <Input name="phone" label={d.common.phone} type="tel" autoComplete="tel" required placeholder="0754 123 456" error={fe("customer.phone")} />
              <Input name="email" label={t.emailReceipt} type="email" autoComplete="email" error={fe("customer.email")} className="sm:col-span-2" />
            </div>
          </fieldset>

          <fieldset className="card-soft p-6 sm:p-8">
            <legend className="float-left mb-6 font-display text-2xl text-forest-deep">{t.delivery}</legend>
            <div className="clear-both grid gap-5 sm:grid-cols-2">
              {shipsAbroad(shipping) && (
                <div className="sm:col-span-2">
                  <label htmlFor="country" className="label">
                    {t.country} <span className="text-gold">*</span>
                  </label>
                  <select id="country" name="country" className="field" value={country} onChange={(e) => setCountry(e.target.value)} required>
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {abroad && <p className="mt-1.5 text-xs text-muted">{t.abroadNote}</p>}
                </div>
              )}
              {abroad ? (
                <Input name="city" label={t.city} autoComplete="address-level2" required value={city} onChange={(e) => setCity(e.target.value)} error={fe("delivery.city")} />
              ) : (
                <div>
                  <label htmlFor="region" className="label">
                    {t.region} <span className="text-gold">*</span>
                  </label>
                  <select id="region" name="region" className="field" value={region} onChange={(e) => setRegion(e.target.value)} required>
                    {TZ_REGIONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
              )}
              <Input name="address" label={t.address} autoComplete="street-address" required error={fe("delivery.address")} />
              <div className="sm:col-span-2">
                <label htmlFor="notes" className="label">
                  {t.notes}
                </label>
                <textarea id="notes" name="notes" rows={2} className="field" placeholder={t.notesPlaceholder} />
              </div>
            </div>
          </fieldset>

          <fieldset className="card-soft p-6 sm:p-8">
            <legend className="float-left mb-6 font-display text-2xl text-forest-deep">{t.payment}</legend>
            <div className="clear-both grid grid-cols-2 gap-3 sm:grid-cols-3">
              {METHODS.map((m) => (
                <label
                  key={m.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold",
                    method === m.id ? "border-forest bg-leaf-50 shadow-soft" : "border-line bg-white hover:border-leaf-300",
                  )}
                >
                  <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="sr-only" />
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: m.color }} aria-hidden>
                    {m.id === "card" ? <CreditCard className="size-5" /> : m.short}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-forest-deep">{m.id === "card" ? t.card : m.label}</span>
                    <span className="block truncate text-xs text-muted">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {method !== "card" ? (
              <div className="mt-5">
                <Input
                  name="payPhone"
                  label={t.momoNumber}
                  type="tel"
                  placeholder={t.momoPlaceholder}
                  error={fe("payment.phone")}
                  hint={t.momoHint}
                />
              </div>
            ) : (
              <div className="mt-5">
                {cardGateways.length > 1 && (
                  <fieldset className="mb-4">
                    <legend className="label">{t.cardGateway}</legend>
                    <div className="flex flex-wrap gap-2">
                      {cardGateways.map((g) => (
                        <label
                          key={g.id}
                          className={cn(
                            "cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold",
                            gateway === g.id ? "border-forest bg-leaf-50 text-forest-deep" : "border-line bg-white text-muted hover:border-leaf-300",
                          )}
                        >
                          <input type="radio" name="gateway" value={g.id} checked={gateway === g.id} onChange={() => setGateway(g.id)} className="sr-only" />
                          {g.name}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <p className="text-sm text-muted">{t.cardNote}</p>
              </div>
            )}
            {mockMode && (
              <p className="mt-4 rounded-xl bg-gold-soft px-4 py-2 text-sm text-forest-deep">
                <strong>{t.testMode}</strong> {t.testModeBody}
              </p>
            )}
          </fieldset>
          <div aria-hidden className="absolute -left-[9999px]" dir="ltr">
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </div>
        </div>

        <aside className="glass h-fit rounded-[2rem] p-6 sm:p-8 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl text-forest-deep">{t.summary}</h2>
          <ul className="mt-5 divide-y divide-line">
            {items.map((i) => (
              <li key={i.variantId} className={cn("flex justify-between gap-3 py-3 text-sm", itemErrors[i.variantId] && "text-red-700")}>
                <span>
                  <span className="font-semibold">{i.quantity} ×</span> {i.name} <span className="text-muted">({i.variantLabel})</span>
                </span>
                <Price tzs={i.unitPrice * i.quantity} className="shrink-0 font-medium" />
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4">
            <div className="flex justify-between">
              <dt className="text-muted">{d.common.subtotal}</dt>
              <dd>
                <Price tzs={subtotal} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{fmt(t.deliveryTo, { region: destination || "…" })}</dt>
              <dd>{feeOrNull === null ? "—" : fee === 0 ? d.common.free : <Price tzs={fee} />}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold text-forest-deep">
              <dt>{d.common.total}</dt>
              <dd>
                <Price tzs={total} />
              </dd>
            </div>
          </dl>
          <button type="submit" disabled={submitting || feeOrNull === null} className="btn btn-primary mt-6 h-14 w-full text-base disabled:opacity-60">
            {submitting ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
            {submitting ? t.starting : fmt(t.pay, { amount: money(total, "TZS") })}
          </button>
          {currency !== "TZS" && <p className="mt-3 text-center text-sm text-forest-deep">{rich(t.chargedIn, { amount: <strong>{money(total, "TZS")}</strong> })}</p>}
          <p className="mt-3 text-center text-xs text-muted">{t.confirmed}</p>
        </aside>
      </form>
    </>
  );
}

function Input({
  name,
  label,
  error,
  hint,
  className,
  required,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; error?: string; hint?: string }) {
  const id = `co-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="text-gold"> *</span>}
      </label>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={cn("field", error && "!border-red-600")}
        {...rest}
      />
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
