import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Card } from "@/components/admin/ui";
import { RoleForm } from "@/components/admin/RoleForm";
import { site } from "@/lib/site";
import { ShippingForm } from "@/components/admin/ShippingForm";
import { getShippingSettings } from "@/lib/shipping-store";
import { HeroModeForm } from "@/components/admin/HeroModeForm";
import { getHeroMode } from "@/lib/hero-mode";

import { cardGateways, mobileProviderId } from "@/lib/payments";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const me = await requireAdmin();
  const [shipping, heroMode] = await Promise.all([getShippingSettings(), getHeroMode()]);
  const mobile = mobileProviderId();
  const cards = cardGateways();
  const rows: Array<[string, string, boolean]> = [
    ["Data store", db().name === "supabase" ? "Supabase" : "Local JSON file (development only)", db().name === "supabase"],
    ["Admin auth", isSupabaseConfigured() ? "Supabase Auth + roles" : "Dev password (ADMIN_DEV_PASSWORD)", isSupabaseConfigured()],
    ["Mobile money (USSD push)", mobile, mobile !== "mock"],
    ["Card payments", cards.map((c) => c.name).join(", ") || "None configured", cards.length > 0 && cards.every((c) => c.id !== "mock")],
    ...[...new Set([mobile, ...cards.map((c) => c.id)])].map(
      (id) => [`Webhook URL (${id})`, `${site.url}/api/payments/webhook/${id}`, true] as [string, string, boolean],
    ),
    ["Site URL", site.url, !site.url.includes("localhost")],
    ["SMS / email", process.env.NOTIFY_WEBHOOK_URL ? "Webhook configured" : "Logged to server console (connect a provider)", Boolean(process.env.NOTIFY_WEBHOOK_URL)],
  ];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-forest-deep">Settings</h1>
      <Card title="Home page hero">
        <HeroModeForm mode={heroMode} />
      </Card>
      <Card title="Shipping prices">
        <ShippingForm settings={shipping} />
      </Card>
      <Card title="System status">
        <dl className="divide-y divide-line text-sm">
          {rows.map(([k, v, ok]) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="flex items-center gap-2 font-medium">
                <span aria-hidden className={ok ? "size-2 rounded-full bg-leaf" : "size-2 rounded-full bg-gold"} />
                <code className="text-xs">{v}</code>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted">Configure these in your environment variables — see README.md.</p>
      </Card>
      <Card title="Admin users">
        {me.mode === "supabase" ? (
          <RoleForm />
        ) : (
          <p className="text-sm text-muted">Connect Supabase to manage multiple admin and staff accounts. Until then, the development password protects this dashboard.</p>
        )}
      </Card>
    </div>
  );
}
