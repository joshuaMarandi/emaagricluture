import "server-only";
import { en, type Dictionary } from "@/content/en";
import { sw } from "@/content/sw";
import { fr } from "@/content/fr";
import { ar } from "@/content/ar";
import { fi } from "@/content/fi";
import { de } from "@/content/de";
import { defaultLocale, isLocale, type Locale } from "./config";

export * from "./config";

const dictionaries: Record<Locale, Dictionary> = { en, sw, fr, ar, fi, de };

export function getDictionary(locale: string = defaultLocale): Dictionary {
  return dictionaries[isLocale(locale) ? locale : defaultLocale];
}

/** Resolves the `lang` route param (validated by the proxy) to a Locale. */
export async function langOf(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : defaultLocale;
}
