import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Smartphone } from "lucide-react";
import { signMockWebhook, verifyMockLink } from "@/lib/payments/providers/mock";
import { db } from "@/lib/data";
import { formatTZS } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/payments/types";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Payment simulator", robots: { index: false } };
export const dynamic = "force-dynamic";

type SP = { ref?: string; order?: string; amount?: string; method?: string; sig?: string };

/**
 * TEST-MODE PAYMENT SIMULATOR. Plays the part of the customer's phone / the
 * gateway: approving sends a signed webhook to /api/payments/webhook/mock,
 * exercising exactly the same code path a real provider would.
 */
export default async function MockPayPage({ searchParams }: { searchParams: Promise<SP> }) {
  if ((process.env.PAYMENT_PROVIDER || "mock") !== "mock") notFound();
  const sp = await searchParams;
  const { ref = "", order = "", amount = "", method = "mpesa", sig = "" } = sp;
  if (!verifyMockLink(ref, order, amount, sig)) notFound();
  const o = await db().getOrderByNumber(order);
  if (!o) notFound();

  async function respond(formData: FormData) {
    "use server";
    const decision = formData.get("decision") === "approve" ? "succeeded" : "failed";
    const body = JSON.stringify({ reference: ref, order, amount: Number(amount), status: decision });
    const res = await fetch(`${site.url}/api/payments/webhook/mock`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-mock-signature": signMockWebhook(body) },
      body,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Webhook failed: ${res.status}`);
    const current = await db().getOrderByNumber(order);
    redirect(`/checkout/success?order=${order}&t=${current?.tracking_token ?? ""}`);
  }

  const label = PAYMENT_METHOD_LABELS[method as PaymentMethod] ?? method;
  return (
    <section className="grid min-h-svh place-items-center bg-gradient-to-br from-leaf-100 to-gold-soft px-4 pb-16 pt-28">
      <div className="w-full max-w-sm rounded-[2.5rem] border-8 border-charcoal bg-white p-6 text-center shadow-2xl">
        <p className="rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-forest-deep">Test mode simulator</p>
        <Smartphone className="mx-auto mt-6 size-10 text-forest" aria-hidden />
        <h1 className="mt-3 font-display text-2xl text-forest-deep">{label} payment request</h1>
        <p className="mt-3 text-muted">
          <span className="font-semibold">{site.name}</span> is requesting
        </p>
        <p className="mt-1 font-display text-4xl text-forest-deep">{formatTZS(Number(amount))}</p>
        <p className="mt-2 text-sm text-muted">
          Order {order} · Ref {ref}
        </p>
        <p className="mt-1 text-sm text-muted">Current status: {o.status}</p>
        <form action={respond} className="mt-8 grid gap-3">
          <button name="decision" value="approve" className="btn btn-primary h-12">
            Enter PIN &amp; approve
          </button>
          <button name="decision" value="decline" className="btn btn-ghost h-12">
            Decline
          </button>
        </form>
      </div>
    </section>
  );
}
