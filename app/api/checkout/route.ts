import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { CheckoutError, placeOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const rl = await rateLimit("checkout", 8, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[issue.path.join(".")] ??= issue.message;
    return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 400 });
  }
  try {
    const result = await placeOrder(parsed.data);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message, items: e.details }, { status: 409 });
    console.error("[checkout]", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
