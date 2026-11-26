import { en, type Dictionary } from "@/content/en";

/**
 * i18n entry point. English is the default. To add Swahili:
 *   1. create content/sw.ts exporting `sw: Dictionary`
 *   2. register it below
 *   3. read the locale from a cookie or a /[locale] segment and pass it to getDictionary
 */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

const dictionaries: Record<Locale, Dictionary> = { en };

export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale] ?? dictionaries[defaultLocale];
}
