import { NextResponse } from "next/server";
import { getProvider } from "@/lib/payments";
import { applyPaymentEvent } from "@/lib/orders";

/**
 * Payment gateway callbacks: POST /api/payments/webhook/{mock|selcom|snippe|payme}
 * The provider adapter verifies the signature before anything is trusted.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/payments/webhook/[provider]">) {
  const { provider: id } = await ctx.params;
  const provider = getProvider(id);
  if (!provider) return NextResponse.json({ error: "unknown provider" }, { status: 404 });

  const rawBody = await req.text();
  if (rawBody.length > 100_000) return NextResponse.json({ error: "payload too large" }, { status: 413 });

  let event;
  try {
    event = await provider.parseWebhook({ headers: req.headers, rawBody });
  } catch (e) {
    console.error(`[webhook:${id}] parse error`, e);
    return NextResponse.json({ error: "bad payload" }, { status: 400 });
  }
  if (!event) return NextResponse.json({ error: "invalid signature" }, { status: 401 });

  const result = await applyPaymentEvent(id, event);
  if (!result.ok) console.warn(`[webhook:${id}] not applied: ${result.reason}`, event.reference);
  // 200 for authenticated calls so gateways don't retry forever; problems are logged.
  return NextResponse.json({ received: true, applied: result.ok });
}
