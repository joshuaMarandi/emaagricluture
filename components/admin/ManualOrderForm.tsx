"use client";

import { useActionState, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createManualOrderAction } from "@/app/admin/actions";
import { TZ_REGIONS } from "@/lib/delivery";
import { formatTZS } from "@/lib/format";
import { countryName, HOME_COUNTRY, shippingFee, ZONES, type ShippingSettings } from "@/lib/shipping";
import { ALL_PAYMENT_METHODS, ORDER_CHANNELS, type OrderChannel, type PaymentMethod } from "@/lib/data/types";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments/types";
import { FormMessage, SubmitButton } from "./ui";

export type PickableProduct = { id: string; name: string; variants: { id: string; label: string; price: number; stock: number }[] };

type Line =
  | { key: number; kind: "variant"; variantId: string; quantity: number }
  | { key: number; kind: "custom"; name: string; label: string; unitPrice: number; quantity: number };

const CHANNEL_LABELS: Record<OrderChannel, string> = {
  website: "Website",
  phone: "Phone call",
  whatsapp: "WhatsApp",
  walk_in: "Walk-in / in person",
  email: "Email",
  export: "Export / wholesale deal",
  other: "Other",
};
const STATUSES = [
  ["pending", "Awaiting payment"],
  ["paid", "Paid"],
  ["processing", "Paid — being prepared"],
  ["shipped", "Paid — shipped"],
  ["delivered", "Paid — delivered"],
] as const;

const COUNTRIES = [HOME_COUNTRY, ...ZONES.flatMap((z) => [...z.countries])]
  .map((c) => ({ code: c, name: countryName(c) }))
  .sort((a, b) => (a.code === HOME_COUNTRY ? -1 : b.code === HOME_COUNTRY ? 1 : a.name.localeCompare(b.name)));

let nextKey = 1;

/** Admin order builder for sales made outside the website. */
export function ManualOrderForm({ products, shipping }: { products: PickableProduct[]; shipping: ShippingSettings }) {
  const [state, action] = useActionState(createManualOrderAction, undefined);
  const variants = useMemo(
    () => new Map(products.flatMap((p) => p.variants.map((v) => [v.id, { ...v, product: p.name }] as const))),
    [products],
  );
  const firstVariant = products[0]?.variants[0]?.id ?? "";

  const [channel, setChannel] = useState<OrderChannel>("phone");
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [country, setCountry] = useState(HOME_COUNTRY);
  const [region, setRegion] = useState<string>("Dar es Salaam");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>(firstVariant ? [{ key: nextKey++, kind: "variant", variantId: firstVariant, quantity: 1 }] : []);
  const [autoFee, setAutoFee] = useState(true);
  const [manualFee, setManualFee] = useState(0);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number][0]>("paid");
  const [commitStock, setCommitStock] = useState(true);

  const lineTotal = (l: Line) => (l.kind === "custom" ? l.unitPrice * l.quantity : (variants.get(l.variantId)?.price ?? 0) * l.quantity);
  const subtotal = lines.reduce((n, l) => n + lineTotal(l), 0);
  const suggested = shippingFee(shipping, { country, region }, subtotal);
  const fee = autoFee ? suggested : manualFee;
  const total = subtotal + (fee ?? 0);
  const abroad = country !== HOME_COUNTRY;

  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? ({ ...l, ...patch } as Line) : l)));

  const payload = JSON.stringify({
    channel,
    customer,
    delivery: { country, region: abroad ? "" : region, city: abroad ? city : "", address, notes },
    items: lines.map(({ key: _k, ...l }) => l),
    deliveryFee: autoFee ? null : manualFee,
    payment: { method, reference },
    status,
    commitStock,
  });

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
      <input type="hidden" name="payload" value={payload} />
      <div className="space-y-6">
        <Section title="Customer">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Order came in via">
              <select className="field" value={channel} onChange={(e) => setChannel(e.target.value as OrderChannel)}>
                {ORDER_CHANNELS.filter((c) => c !== "website").map((c) => (
                  <option key={c} value={c}>
                    {CHANNEL_LABELS[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Full name *">
              <input className="field" required value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
            </Field>
            <Field label="Phone *">
              <input className="field" type="tel" required placeholder="0754 123 456" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input className="field" type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />
            </Field>
          </div>
        </Section>

        <Section title="Items">
          <ul className="space-y-3">
            {lines.map((l) => (
              <li key={l.key} className="grid items-end gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_auto_auto_auto]">
                {l.kind === "variant" ? (
                  <Field label="Product">
                    <select className="field" value={l.variantId} onChange={(e) => update(l.key, { variantId: e.target.value })}>
                      {products.map((p) => (
                        <optgroup key={p.id} label={p.name}>
                          {p.variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {p.name} — {v.label} · {formatTZS(v.price)} · {v.stock} in stock
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-[1fr_8rem_9rem]">
                    <Field label="Custom item">
                      <input className="field" placeholder="e.g. Hass avocado, export grade" value={l.name} onChange={(e) => update(l.key, { name: e.target.value })} />
                    </Field>
                    <Field label="Size / unit">
                      <input className="field" placeholder="e.g. 4 kg box" value={l.label} onChange={(e) => update(l.key, { label: e.target.value })} />
                    </Field>
                    <Field label="Unit price (TZS)">
                      <input className="field" inputMode="numeric" value={l.unitPrice} onChange={(e) => update(l.key, { unitPrice: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                    </Field>
                  </div>
                )}
                <Field label="Qty">
                  <input className="field w-24" type="number" min={1} value={l.quantity} onChange={(e) => update(l.key, { quantity: Math.max(1, Number(e.target.value) || 1) })} />
                </Field>
                <p className="pb-3 text-right text-sm font-semibold tabular-nums sm:w-32">{formatTZS(lineTotal(l))}</p>
                <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="mb-1.5 grid size-10 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-700" aria-label="Remove item">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            {firstVariant && (
              <button type="button" className="btn btn-ghost !min-h-10 !px-4 text-sm" onClick={() => setLines((ls) => [...ls, { key: nextKey++, kind: "variant", variantId: firstVariant, quantity: 1 }])}>
                <Plus className="size-4" aria-hidden /> Add product
              </button>
            )}
            <button type="button" className="btn btn-ghost !min-h-10 !px-4 text-sm" onClick={() => setLines((ls) => [...ls, { key: nextKey++, kind: "custom", name: "", label: "", unitPrice: 0, quantity: 1 }])}>
              <Plus className="size-4" aria-hidden /> Add custom item
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">Catalogue items use the current shop price. Use a custom item for bulk / export deals or anything not in the shop.</p>
        </Section>

        <Section title="Delivery">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Country">
              <select className="field" value={country} onChange={(e) => setCountry(e.target.value)}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            {abroad ? (
              <Field label="City *">
                <input className="field" value={city} onChange={(e) => setCity(e.target.value)} />
              </Field>
            ) : (
              <Field label="Region">
                <select className="field" value={region} onChange={(e) => setRegion(e.target.value)}>
                  {TZ_REGIONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Address / pick-up details *" className="sm:col-span-2">
              <input className="field" placeholder="Street, area, landmark — or “Pick-up at Morogoro office”" value={address} onChange={(e) => setAddress(e.target.value)} />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <textarea className="field" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
        </Section>
      </div>

      <aside className="h-fit space-y-6 xl:sticky xl:top-6">
        <Section title="Payment">
          <div className="grid gap-4">
            <Field label="Status">
              <select className="field" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                {STATUSES.map(([v, label]) => (
                  <option key={v} value={v}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Paid with">
              <select className="field" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {ALL_PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Payment reference (optional)">
              <input className="field" placeholder="M-Pesa code, bank ref, receipt no." value={reference} onChange={(e) => setReference(e.target.value)} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={commitStock} onChange={(e) => setCommitStock(e.target.checked)} className="size-4 accent-[#2f7d1c]" />
              Take catalogue items out of stock (when paid)
            </label>
          </div>
        </Section>

        <Section title="Summary">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{formatTZS(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Delivery</dt>
              <dd className="tabular-nums">{fee === null ? "—" : formatTZS(fee)}</dd>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={autoFee} onChange={(e) => setAutoFee(e.target.checked)} className="size-3.5 accent-[#2f7d1c]" />
              Use the price from Settings → Shipping
            </label>
            {!autoFee && (
              <input className="field !min-h-9 !py-1.5" inputMode="numeric" aria-label="Delivery fee (TZS)" value={manualFee} onChange={(e) => setManualFee(Number(e.target.value.replace(/\D/g, "")) || 0)} />
            )}
            {autoFee && suggested === null && <p className="text-xs text-red-700">No shipping price for this country — untick the box and type a fee.</p>}
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatTZS(total)}</dd>
            </div>
          </dl>
          <div className="mt-4 space-y-3">
            <SubmitButton className="w-full" disabled={!lines.length || fee === null}>
              Create order
            </SubmitButton>
            <FormMessage state={state} />
          </div>
        </Section>
      </aside>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <h2 className="mb-4 font-display text-xl text-forest-deep">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
