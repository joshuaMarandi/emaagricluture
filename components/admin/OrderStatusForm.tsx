"use client";

import { useActionState } from "react";
import { updateOrderStatusAction } from "@/app/admin/actions";
import type { OrderStatus } from "@/lib/data/types";
import { FormMessage, SubmitButton } from "./ui";

export function OrderStatusForm({ orderId, next }: { orderId: string; next: OrderStatus[] }) {
  const [state, action] = useActionState(updateOrderStatusAction, undefined);
  if (!next.length)
    return (
      <div className="space-y-3">
        <FormMessage state={state} />
        <p className="text-sm text-muted">This order is final — no further status changes.</p>
      </div>
    );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="flex flex-wrap gap-2">
        {next.map((s) => (
          <SubmitButton key={s} name="status" value={s} variant={s === "cancelled" || s === "failed" ? "danger" : "primary"} className="capitalize">
            Mark {s}
          </SubmitButton>
        ))}
      </div>
      <FormMessage state={state} />
    </form>
  );
}
