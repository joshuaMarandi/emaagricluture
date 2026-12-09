import type { MetadataRoute } from "next";
import { db } from "@/lib/data";
import { site } from "@/lib/site";
import { intlLocale, localePath, locales } from "@/lib/i18n/config";

export const revalidate = 3600;

/** Every page in every language, each listing its translations (hreflang). */
const alternates = (path: string) => ({
  languages: Object.fromEntries(locales.map((l) => [intlLocale[l], `${site.url}${localePath(l, path)}`])),
});

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const paths = ["/", "/about", "/services", "/community", "/partners", "/contact", "/wholesale", "/shop", "/orders/track"];
  const pages = paths.map((p) => ({
    url: `${site.url}${p === "/" ? "" : p}`,
    lastModified: now,
    changeFrequency: p === "/" || p === "/shop" ? ("weekly" as const) : ("monthly" as const),
    priority: p === "/" ? 1 : p === "/shop" ? 0.9 : 0.7,
    alternates: alternates(p),
  }));
  let products: MetadataRoute.Sitemap = [];
  try {
    products = (await db().listProducts()).map((p) => ({
      url: `${site.url}/shop/${p.slug}`,
      lastModified: new Date(p.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.images.map((i) => i.url),
      alternates: alternates(`/shop/${p.slug}`),
    }));
  } catch {
    /* data store unavailable at build time */
  }
  return [...pages, ...products];
}
