"use client";

import { useActionState, useRef } from "react";
import { Trash2, Upload } from "lucide-react";
import { deleteProductImageAction, uploadProductImageAction } from "@/app/admin/actions";
import type { ProductWithDetails } from "@/lib/data/types";
import { Card, FormMessage, SubmitButton } from "./ui";

export function ImageManager({ product }: { product: ProductWithDetails }) {
  const [state, action] = useActionState(async (prev: Parameters<typeof uploadProductImageAction>[0], fd: FormData) => {
    const r = await uploadProductImageAction(prev, fd);
    if (r?.ok) formRef.current?.reset();
    return r;
  }, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <Card title="Photos">
      {product.images.length === 0 ? (
        <p className="text-sm text-muted">No photos yet — the shop shows the branded packaging artwork until you upload one. Square images (1200×1200) look best.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {product.images.map((img, i) => (
            <li key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-mist">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt ?? ""} className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-white/90 px-2 text-[10px] font-semibold">Main</span>}
              <form action={deleteProductImageAction} className="absolute right-1 top-1">
                <input type="hidden" name="imageId" value={img.id} />
                <button className="grid size-7 place-items-center rounded-full bg-white/90 text-red-700 opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100" aria-label="Delete image">
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form ref={formRef} action={action} className="mt-4 space-y-3">
        <input type="hidden" name="productId" value={product.id} />
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line p-5 text-center text-sm text-muted hover:border-leaf-300">
          <Upload className="size-5 text-leaf-600" aria-hidden />
          <span>Choose JPG, PNG, WebP or AVIF (max 5 MB)</span>
          <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif" className="text-xs" required />
        </label>
        <input name="alt" className="field !min-h-10 !py-2" placeholder="Alt text (describe the photo)" maxLength={160} />
        <SubmitButton className="w-full">Upload photo</SubmitButton>
        <FormMessage state={state} />
      </form>
    </Card>
  );
}
