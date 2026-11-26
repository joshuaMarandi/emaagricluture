import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac } from "crypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { safeEqual } from "@/lib/payments/crypto";

export type AdminUser = { id: string; email: string; role: "admin" | "staff"; mode: "supabase" | "local" };

export const LOCAL_ADMIN_COOKIE = "ema_admin";
const LOCAL_TTL_MS = 12 * 60 * 60 * 1000;

/** Local (no Supabase) admin is only for development. */
export const localAdminEnabled = () =>
  !isSupabaseConfigured() && (process.env.NODE_ENV !== "production" || process.env.ALLOW_LOCAL_DATA === "true");

const localSecret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_DEV_PASSWORD || "dev-only-secret";
export const localPassword = () => process.env.ADMIN_DEV_PASSWORD || "ema-admin-dev";

export function signLocalSession(email: string) {
  const exp = Date.now() + LOCAL_TTL_MS;
  const payload = `${email}|${exp}`;
  return `${Buffer.from(payload).toString("base64url")}.${createHmac("sha256", localSecret()).update(payload).digest("base64url")}`;
}

function verifyLocalSession(token: string | undefined): string | null {
  if (!token) return null;
  const [p, sig] = token.split(".");
  if (!p || !sig) return null;
  const payload = Buffer.from(p, "base64url").toString();
  const expected = createHmac("sha256", localSecret()).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  const [email, exp] = payload.split("|");
  return Number(exp) > Date.now() ? email : null;
}

/** Returns the signed-in admin/staff user, or null. */
export async function getAdmin(): Promise<AdminUser | null> {
  if (localAdminEnabled()) {
    const email = verifyLocalSession((await cookies()).get(LOCAL_ADMIN_COOKIE)?.value);
    return email ? { id: "local-admin", email, role: "admin", mode: "local" } : null;
  }
  if (!isSupabaseConfigured()) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: role } = await supabaseAdmin().from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
  if (!role) return null;
  return { id: data.user.id, email: data.user.email ?? "", role: role.role, mode: "supabase" };
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdmin();
  if (!user) redirect("/admin/login");
  return user;
}
