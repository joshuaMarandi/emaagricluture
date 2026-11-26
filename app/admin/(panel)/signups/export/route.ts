import { db } from "@/lib/data";
import { getAdmin } from "@/lib/auth";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // neutralise spreadsheet formula injection and quote everything
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET() {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const rows = await db().listSignups();
  const header = ["created_at", "name", "phone", "email", "region", "age_group", "gender", "program", "message"];
  const csv = [header.join(","), ...rows.map((r) => header.map((h) => esc(r[h as keyof typeof r])).join(","))].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ema-education-signups-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
