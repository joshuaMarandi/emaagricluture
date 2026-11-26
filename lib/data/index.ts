import "server-only";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { DataDriver } from "./driver";
import { localDriver } from "./local";
import { supabaseDriver } from "./supabase";

/**
 * The single entry point for data access. Uses Supabase when configured,
 * otherwise the local JSON driver (development only).
 */
export function db(): DataDriver {
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseDriver;
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_DATA !== "true") {
    throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.");
  }
  return localDriver;
}

export async function getContentOverrides() {
  return db().getContent();
}

export type * from "./types";
export type { ProductFilter, Stats } from "./driver";
