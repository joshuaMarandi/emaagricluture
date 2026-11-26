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

/**
 * For public pages: run a read and fall back instead of crashing the page if
 * the database is unreachable or misconfigured (the error is logged).
 */
export async function safeRead<T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error(`[data] ${label} failed:`, (e as Error).message);
    return fallback;
  }
}

export async function getContentOverrides() {
  return db().getContent();
}

export type * from "./types";
export type { ProductFilter, Stats } from "./driver";
