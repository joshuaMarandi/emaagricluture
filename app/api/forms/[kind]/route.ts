import { NextResponse } from "next/server";
import { db } from "@/lib/data";
import { contactSchema, educationSchema, partnerSchema, wholesaleSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { notify } from "@/lib/notifications";

type Issue = { path: PropertyKey[]; message: string };

function fail(issues: Issue[]) {
  const fields: Record<string, string> = {};
  for (const i of issues) fields[i.path.map(String).join(".")] ??= i.message;
  return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 400 });
}

/** Lead forms: POST /api/forms/{contact|wholesale|partner|education} */
export async function POST(req: Request, ctx: RouteContext<"/api/forms/[kind]">) {
  const { kind } = await ctx.params;
  const rl = await rateLimit(`form-${kind}`, 5, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Too many submissions. Please try again later." }, { status: 429 });
  const body = await req.json().catch(() => null);

  try {
    switch (kind) {
      case "contact": {
        const r = contactSchema.safeParse(body);
        if (!r.success) return fail(r.error.issues);
        const { name, email, phone, subject, message } = r.data;
        await db().createInquiry({ kind: "contact", name, email, phone: phone || null, company: null, country: null, message, data: { subject } });
        await notify({ type: "inquiry.created", kind, name, email });
        break;
      }
      case "wholesale": {
        const r = wholesaleSchema.safeParse(body);
        if (!r.success) return fail(r.error.issues);
        const { name, email, phone, company, country, message, website: _w, ...rest } = r.data;
        await db().createInquiry({ kind: "wholesale", name, email, phone: phone || null, company, country, message, data: rest });
        await notify({ type: "inquiry.created", kind, name, email });
        break;
      }
      case "partner": {
        const r = partnerSchema.safeParse(body);
        if (!r.success) return fail(r.error.issues);
        const { name, email, phone, company, country, message, type } = r.data;
        await db().createInquiry({ kind: "partner", name, email, phone: phone || null, company, country, message, data: { type } });
        await notify({ type: "inquiry.created", kind, name, email });
        break;
      }
      case "education": {
        const r = educationSchema.safeParse(body);
        if (!r.success) return fail(r.error.issues);
        const d = r.data;
        await db().createSignup({
          name: d.name,
          phone: d.phone,
          email: d.email,
          region: d.region,
          age_group: d.ageGroup ?? null,
          gender: d.gender ?? null,
          program: d.program,
          message: d.message,
        });
        await notify({ type: "signup.created", name: d.name, program: d.program });
        break;
      }
      default:
        return NextResponse.json({ error: "Unknown form" }, { status: 404 });
    }
  } catch (e) {
    console.error(`[form:${kind}]`, e);
    return NextResponse.json({ error: "We couldn't send that right now. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
