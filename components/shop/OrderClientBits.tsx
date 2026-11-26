"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCart } from "@/lib/cart-store";

/** Empties the cart once an order is confirmed as paid. */
export function ClearCart() {
  const clear = useCart((s) => s.clear);
  useEffect(() => clear(), [clear]);
  return null;
}

/** Refreshes the server-rendered confirmation page while payment is pending. */
export function PendingRefresher({ every = 4000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), every);
    return () => window.clearInterval(id);
  }, [router, every]);
  return null;
}
