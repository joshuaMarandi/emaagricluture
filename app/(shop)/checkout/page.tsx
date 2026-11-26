import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/shop/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <section className="pb-[var(--ema-section-y)] pt-28 sm:pt-36">
      <div className="container-ema">
        <h1 className="display text-5xl sm:text-6xl">Checkout</h1>
        <Suspense>
          <CheckoutForm mockMode={(process.env.PAYMENT_PROVIDER || "mock") === "mock"} />
        </Suspense>
      </div>
    </section>
  );
}
