import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin, localAdminEnabled } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  const local = localAdminEnabled();
  return (
    <div className="grid min-h-svh place-items-center bg-gradient-to-br from-leaf-50 via-cream to-gold-soft/60 p-4">
      <div className="w-full max-w-sm rounded-[2rem] border border-line bg-white p-8 shadow-lift">
        <Logo className="mx-auto h-14 w-auto" />
        <h1 className="mt-6 text-center font-display text-3xl text-forest-deep">Admin</h1>
        <p className="mt-1 text-center text-sm text-muted">Sign in to manage the shop and site.</p>
        <LoginForm local={local} />
        {local && (
          <p className="mt-6 rounded-xl bg-gold-soft px-4 py-3 text-xs text-forest-deep">
            <strong>Development mode:</strong> Supabase isn&apos;t configured, so admin uses the password in <code>ADMIN_DEV_PASSWORD</code>
            {process.env.ADMIN_DEV_PASSWORD ? "." : " (default: ema-admin-dev)."}
          </p>
        )}
        {!local && !isSupabaseConfigured() && <p className="mt-6 text-xs text-red-700">Supabase is not configured.</p>}
      </div>
    </div>
  );
}
