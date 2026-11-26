import Link from "next/link";
import { db } from "@/lib/data";
import type { InquiryKind } from "@/lib/data/types";
import { cn } from "@/lib/format";
import { StatusBadge } from "@/components/admin/ui";
import { updateInquiryStatusAction } from "@/app/admin/actions";

export const metadata = { title: "Inquiries" };

const KINDS: Array<{ k?: InquiryKind; label: string }> = [
  { label: "All" },
  { k: "wholesale", label: "Wholesale / export" },
  { k: "partner", label: "Partnerships" },
  { k: "contact", label: "Contact" },
];

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const k = KINDS.find((x) => x.k === kind)?.k;
  const list = await db().listInquiries(k);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-forest-deep">Inquiries</h1>
      <nav className="flex flex-wrap gap-2" aria-label="Inquiry type">
        {KINDS.map((x) => (
          <Link
            key={x.label}
            href={x.k ? `/admin/inquiries?kind=${x.k}` : "/admin/inquiries"}
            className={cn("rounded-full border px-3 py-1.5 text-sm", x.k === k ? "border-forest bg-forest text-white" : "border-line bg-white hover:border-leaf-300")}
          >
            {x.label}
          </Link>
        ))}
      </nav>
      <ul className="space-y-3">
        {list.map((i) => (
          <li key={i.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf-700">{i.kind}</p>
                <p className="mt-1 font-semibold text-forest-deep">
                  {i.name}
                  {i.company && <span className="font-normal text-muted"> · {i.company}</span>}
                  {i.country && <span className="font-normal text-muted"> · {i.country}</span>}
                </p>
                <p className="text-sm">
                  <a href={`mailto:${i.email}`} className="text-forest hover:underline">
                    {i.email}
                  </a>
                  {i.phone && (
                    <>
                      {" · "}
                      <a href={`tel:${i.phone}`} className="text-forest hover:underline">
                        {i.phone}
                      </a>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={i.status} />
                <form action={updateInquiryStatusAction} className="flex gap-1">
                  <input type="hidden" name="id" value={i.id} />
                  {(["new", "in_progress", "closed"] as const)
                    .filter((s) => s !== i.status)
                    .map((s) => (
                      <button key={s} name="status" value={s} className="rounded-full border border-line px-2.5 py-1 text-xs capitalize hover:border-leaf-300">
                        {s.replace("_", " ")}
                      </button>
                    ))}
                </form>
              </div>
            </div>
            {Object.keys(i.data ?? {}).length > 0 && (
              <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {Object.entries(i.data).map(([key, v]) =>
                  v ? (
                    <div key={key}>
                      <dt className="inline capitalize text-muted">{key}: </dt>
                      <dd className="inline font-medium">{String(v)}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
            )}
            {i.message && <p className="mt-3 whitespace-pre-line rounded-xl bg-mist/60 p-3 text-sm">{i.message}</p>}
            <p className="mt-2 text-xs text-muted">{new Date(i.created_at).toLocaleString("en-GB")}</p>
          </li>
        ))}
        {list.length === 0 && <li className="rounded-2xl border border-line bg-white p-10 text-center text-muted">No inquiries yet.</li>}
      </ul>
    </div>
  );
}
