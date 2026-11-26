import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "./config";

let admin: SupabaseClient | null = null;
let anon: SupabaseClient | null = null;

/**
 * Service-role client. Bypasses RLS — use ONLY in server code after validating
 * input and checking permissions. Never import from a client component.
 */
export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL not set");
  admin ??= createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** Anonymous client (RLS enforced) for public catalogue reads. */
export function supabaseAnon(): SupabaseClient {
  anon ??= createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  return anon;
}
