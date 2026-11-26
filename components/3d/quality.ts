"use client";

import type { QualityTier } from "./story-store";

export type QualitySettings = {
  tier: QualityTier;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  postprocessing: boolean;
  depthOfField: boolean;
  /** multiplier for instanced detail (crops, wheat, dots, particles) */
  density: number;
};

/**
 * `?cinema=1`: offline capture mode (frames rendered for the scroll film). Speed
 * doesn't matter there, so it maxes out shadows, AO, anti-aliasing and DoF.
 */
export const CINEMA = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("cinema");

export const QUALITY: Record<Exclude<QualityTier, "low">, QualitySettings> = {
  high: {
    tier: "high",
    dpr: CINEMA ? [2, 2] : [1, 1.75],
    shadows: true,
    shadowMapSize: CINEMA ? 4096 : 2048,
    postprocessing: true,
    depthOfField: true,
    density: 1,
  },
  medium: {
    tier: "medium",
    dpr: [1, 1.35],
    shadows: true,
    shadowMapSize: 1024,
    postprocessing: false,
    depthOfField: false,
    density: 0.5,
  },
};

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

function hasWebGL2(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * Pick a starting quality tier from cheap device signals. The render loop
 * can still step down at runtime via <PerformanceMonitor/>.
 *
 *  low    → 2D parallax fallback (no WebGL, reduced motion, data saver, very weak device)
 *  medium → phones / tablets / modest laptops: lower DPR, half detail, no post-processing
 *  high   → desktop GPUs: full detail + bloom / DoF / vignette
 */
export function detectTier(): QualityTier {
  if (typeof window === "undefined") return "medium";
  const nav = navigator as NavigatorExtras;
  const params = new URLSearchParams(window.location.search);
  const forced = params.get("quality");
  if (forced === "low" || forced === "medium" || forced === "high") return forced;
  if (CINEMA) return "high";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "low";
  if (nav.connection?.saveData) return "low";
  if (!hasWebGL2()) return "low";

  const mem = nav.deviceMemory ?? 4;
  const cores = nav.hardwareConcurrency ?? 4;
  if (mem <= 2 || cores <= 2) return "low";
  if (nav.connection?.effectiveType && /(^|-)2g$/.test(nav.connection.effectiveType)) return "low";

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.screen.width, window.screen.height) < 820;
  if (coarse || small || mem <= 4 || cores <= 4) return "medium";
  return "high";
}
