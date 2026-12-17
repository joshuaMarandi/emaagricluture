import "server-only";
import { db } from "@/lib/data";

/** What the home page hero shows: the interactive 3D story or the scroll-scrubbed video. */
export type HeroMode = "3d" | "video";

export const HERO_MODES: readonly HeroMode[] = ["3d", "video"];
export const HERO_MODE_KEY = "hero_display";
export const DEFAULT_HERO_MODE: HeroMode = "3d";

export const isHeroMode = (v: unknown): v is HeroMode => typeof v === "string" && (HERO_MODES as readonly string[]).includes(v);

/** Current hero mode (Admin → Settings); falls back to the default if the store is unreachable. */
export async function getHeroMode(): Promise<HeroMode> {
  try {
    const content = await db().getContent();
    const mode = (content[HERO_MODE_KEY] as { mode?: unknown } | undefined)?.mode;
    return isHeroMode(mode) ? mode : DEFAULT_HERO_MODE;
  } catch (e) {
    console.error("[hero] using default mode:", (e as Error).message);
    return DEFAULT_HERO_MODE;
  }
}
