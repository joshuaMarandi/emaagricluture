"use client";

import { useActionState } from "react";
import { saveShippingAction } from "@/app/admin/actions";
import { TZ_REGIONS } from "@/lib/delivery";
import { countryName, ZONES, type ShippingSettings } from "@/lib/shipping";
import { FormMessage, SubmitButton } from "./ui";

/** Admin → Settings → Shipping: per-region prices in Tanzania + per-zone prices abroad (all TZS). */
export function ShippingForm({ settings }: { settings: ShippingSettings }) {
  const [state, action] = useActionState(saveShippingAction, undefined);
  return (
    <form action={action} className="space-y-8">
      <section>
        <h3 className="font-semibold text-forest-deep">Tanzania</h3>
        <div className="mt-3 max-w-sm">
          <label htmlFor="freeThreshold" className="label">
            Free delivery for orders from (TZS)
          </label>
          <input id="freeThreshold" name="freeThreshold" inputMode="numeric" defaultValue={settings.freeThreshold} className="field" />
          <p className="mt-1 text-xs text-muted">Applies inside Tanzania only. Set 0 to always charge delivery.</p>
        </div>
        <div className="mt-5 grid gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
          {TZ_REGIONS.map((r) => (
            <label key={r} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm">
              <span>{r}</span>
              <span className="flex items-center gap-1.5">
                <input name={`region:${r}`} inputMode="numeric" defaultValue={settings.regions[r]} className="field !min-h-9 w-28 !py-1.5 text-right" aria-label={`Delivery fee to ${r} (TZS)`} />
                <span className="text-xs text-muted">TZS</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-forest-deep">Abroad</h3>
        <p className="mt-1 text-sm text-muted">
          Switch a zone on to let customers in those countries order online. One price per order, per zone (TZS). Customers pay by card or mobile money.
        </p>
        <ul className="mt-4 space-y-3">
          {ZONES.map((z) => {
            const v = settings.zones[z.id];
            return (
              <li key={z.id} className="rounded-xl border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2.5 font-medium">
                    <input type="checkbox" name={`zone:${z.id}:enabled`} defaultChecked={v.enabled} className="size-4 accent-[#2f7d1c]" />
                    {z.label}
                  </label>
                  <span className="flex items-center gap-1.5">
                    <input name={`zone:${z.id}:fee`} inputMode="numeric" defaultValue={v.fee} className="field !min-h-9 w-32 !py-1.5 text-right" aria-label={`Shipping fee to ${z.label} (TZS)`} />
                    <span className="text-xs text-muted">TZS</span>
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{z.countries.map((c) => countryName(c)).join(" · ")}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>Save shipping prices</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
