import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { TrackOrder } from "@/components/shop/TrackOrder";

export const metadata: Metadata = { title: "Track your order", description: "Check the status of your EMA Agriculture order." };

export default function TrackPage() {
  return (
    <>
      <PageHero eyebrow="Order tracking" title="Where's my order?" intro="Enter your order number and the phone number you used at checkout." />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema max-w-3xl">
          <TrackOrder />
        </div>
      </section>
    </>
  );
}
