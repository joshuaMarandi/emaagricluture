import { NextResponse } from "next/server";
import { db } from "@/lib/data";
import { trackSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { toMsisdn } from "@/lib/payments/crypto";

/** Public order tracking: order number + the phone used at checkout. */
export async function POST(req: Request) {
  const rl = await rateLimit("track", 20, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  const parsed = trackSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const order = await db().getOrderByNumber(parsed.data.number);
  const match = order && toMsisdn(order.customer_phone) === toMsisdn(parsed.data.phone);
  if (!order || !match) return NextResponse.json({ error: "We couldn't find an order with those details." }, { status: 404 });

  return NextResponse.json({
    number: order.number,
    status: order.status,
    created_at: order.created_at,
    updated_at: order.updated_at,
    total: order.total,
    delivery_region: order.delivery_region,
    items: order.items.map((i) => ({ name: i.product_name, variant: i.variant_label, quantity: i.quantity })),
  });
}
