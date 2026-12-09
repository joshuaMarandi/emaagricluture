/**
 * Locale settings shared by the proxy, server and client.
 * English lives at "/" (no prefix); the others at "/sw", "/fr", "/ar", "/fi", "/de".
 */
export const locales = ["en", "sw", "fr", "ar", "fi", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const localeNames: Record<Locale, string> = {
  en: "English",
  sw: "Kiswahili",
  fr: "Français",
  ar: "العربية",
  fi: "Suomi",
  de: "Deutsch",
};

/** BCP-47 tags for Intl formatting and <html lang>. */
export const intlLocale: Record<Locale, string> = {
  en: "en-GB",
  sw: "sw-TZ",
  fr: "fr-FR",
  ar: "ar",
  fi: "fi-FI",
  de: "de-DE",
};

export const ogLocale: Record<Locale, string> = {
  en: "en_TZ",
  sw: "sw_TZ",
  fr: "fr_FR",
  ar: "ar_AR",
  fi: "fi_FI",
  de: "de_DE",
};

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (locales as readonly string[]).includes(v);

export const dirOf = (lang: Locale) => (lang === "ar" ? "rtl" : "ltr");

/** "/shop" + "fr" → "/fr/shop"; English stays unprefixed. Leaves external/hash links alone. */
export function localePath(lang: Locale, href: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const bare = stripLocale(href);
  if (lang === defaultLocale) return bare;
  return bare === "/" ? `/${lang}` : `/${lang}${bare.startsWith("/?") || bare.startsWith("/#") ? bare.slice(1) : bare}`;
}

/** "/fr/shop?x=1" → "/shop?x=1" */
export function stripLocale(path: string): string {
  const m = path.match(/^\/([a-z]{2})(?=\/|$|\?|#)(.*)$/);
  if (m && isLocale(m[1])) return m[2] ? (m[2].startsWith("/") ? m[2] : `/${m[2]}`) : "/";
  return path;
}

/** Fills "{name}" placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
