import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "../actions";
import { Logo } from "@/components/layout/Logo";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · EMA Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-svh bg-mist/50 lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-svh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 p-4 lg:block lg:p-5">
          <Link href="/admin" aria-label="Admin dashboard">
            <Logo className="h-10 w-auto" />
          </Link>
          <Link href="/" className="text-xs font-medium text-muted hover:text-forest-deep lg:mt-2 lg:block">
            View site ↗
          </Link>
        </div>
        <AdminNav />
        <div className="hidden border-t border-line p-5 text-xs text-muted lg:absolute lg:inset-x-0 lg:bottom-0 lg:block">
          <p className="truncate font-medium text-ink">{user.email}</p>
          <p className="capitalize">
            {user.role} · {user.mode === "local" ? "dev login" : "Supabase"}
          </p>
          <form action={logoutAction} className="mt-3">
            <button className="font-semibold text-forest hover:underline">Sign out</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 p-4 sm:p-6 lg:p-10">
        {children}
        <form action={logoutAction} className="mt-10 lg:hidden">
          <button className="text-sm font-semibold text-forest hover:underline">Sign out ({user.email})</button>
        </form>
      </div>
    </div>
  );
}
