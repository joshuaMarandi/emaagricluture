import { NextResponse } from "next/server";
import { getOrderForCustomer, refreshPaymentStatus } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

/** Status polling for the "approve on your phone" screen. Requires the order's tracking token. */
export async function GET(req: Request, ctx: RouteContext<"/api/orders/[number]">) {
  const rl = await rateLimit("order-poll", 120, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "slow down" }, { status: 429 });
  const { number } = await ctx.params;
  const token = new URL(req.url).searchParams.get("t") ?? "";
  let order = await getOrderForCustomer(number, token);
  if (!order) return NextResponse.json({ error: "not found" }, { status: 404 });
  order = await refreshPaymentStatus(order);
  return NextResponse.json({ number: order.number, status: order.status, total: order.total });
}
