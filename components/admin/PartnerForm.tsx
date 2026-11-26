"use client";

import { useActionState } from "react";
import { savePartnerAction } from "@/app/admin/actions";
import type { Partner } from "@/lib/data/types";
import { FormMessage, SubmitButton } from "./ui";

export function PartnerForm({ partner }: { partner?: Partner }) {
  const [state, action] = useActionState(savePartnerAction, undefined);
  const id = partner?.id ?? "new";
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end">
      {partner && <input type="hidden" name="id" value={partner.id} />}
      <div className="row-span-2 grid size-20 place-items-center overflow-hidden rounded-xl border border-line bg-mist">
        {partner?.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={partner.logo_url} alt="" className="max-h-16 max-w-16 object-contain" />
        ) : (
          <span className="text-xs text-muted">No logo</span>
        )}
      </div>
      <div>
        <label className="label" htmlFor={`pn-${id}`}>
          Name
        </label>
        <input id={`pn-${id}`} name="name" required defaultValue={partner?.name} className="field !min-h-10 !py-2" />
      </div>
      <div>
        <label className="label" htmlFor={`pw-${id}`}>
          Website
        </label>
        <input id={`pw-${id}`} name="website" type="url" defaultValue={partner?.website ?? ""} placeholder="https://" className="field !min-h-10 !py-2" />
      </div>
      <div>
        <label className="label" htmlFor={`pd-${id}`}>
          Short description
        </label>
        <input id={`pd-${id}`} name="description" defaultValue={partner?.description ?? ""} className="field !min-h-10 !py-2" />
      </div>
      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <div>
          <label className="label" htmlFor={`ps-${id}`}>
            Order
          </label>
          <input id={`ps-${id}`} name="sort" type="number" min={0} defaultValue={partner?.sort ?? 0} className="field !min-h-10 !py-2" />
        </div>
        <div>
          <label className="label" htmlFor={`pl-${id}`}>
            Logo
          </label>
          <input id={`pl-${id}`} name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml" className="text-xs" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="active" defaultChecked={partner?.active ?? true} className="size-4 accent-[var(--ema-forest)]" /> Show on site
        </label>
        <SubmitButton>{partner ? "Save" : "Add partner"}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
