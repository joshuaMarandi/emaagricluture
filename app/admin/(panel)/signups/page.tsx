import { db } from "@/lib/data";

export const metadata = { title: "Education sign-ups" };

export default async function SignupsPage() {
  const list = await db().listSignups();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-forest-deep">Education sign-ups</h1>
        <a href="/admin/signups/export" className="btn btn-ghost !min-h-10 !px-4 text-sm">
          Export CSV
        </a>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-soft">
        <table className="w-full min-w-[52rem] text-sm">
          <thead className="bg-mist/60 text-left text-xs uppercase tracking-wider text-muted">
            <tr>
              {["Date", "Name", "Phone", "Email", "Region", "Age", "Gender", "Programme", "Message"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((s) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{new Date(s.created_at).toLocaleDateString("en-GB")}</td>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3">{s.phone}</td>
                <td className="px-4 py-3">{s.email ?? "—"}</td>
                <td className="px-4 py-3">{s.region ?? "—"}</td>
                <td className="px-4 py-3">{s.age_group ?? "—"}</td>
                <td className="px-4 py-3">{s.gender ?? "—"}</td>
                <td className="px-4 py-3">{s.program}</td>
                <td className="max-w-xs truncate px-4 py-3 text-muted" title={s.message ?? ""}>
                  {s.message ?? ""}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted">
                  No sign-ups yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
