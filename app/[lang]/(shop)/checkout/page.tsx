import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  return { title: getDictionary(await langOf(params)).meta.checkout, robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[lang]/checkout">) {
  const t = getDictionary(await langOf(params));
  return (
    <section className="pb-[var(--ema-section-y)] pt-28 sm:pt-36">
      <div className="container-ema">
        <h1 className="display text-5xl sm:text-6xl">{t.common.checkout}</h1>
        <Suspense>
          <CheckoutForm mockMode={(process.env.PAYMENT_PROVIDER || "mock") === "mock"} />
        </Suspense>
      </div>
    </section>
  );
}
