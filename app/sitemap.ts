import type { MetadataRoute } from "next";
import { db } from "@/lib/data";
import { site } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages = ["", "/about", "/services", "/community", "/partners", "/contact", "/wholesale", "/shop", "/orders/track"].map((p) => ({
    url: `${site.url}${p}`,
    lastModified: now,
    changeFrequency: p === "" || p === "/shop" ? ("weekly" as const) : ("monthly" as const),
    priority: p === "" ? 1 : p === "/shop" ? 0.9 : 0.7,
  }));
  let products: MetadataRoute.Sitemap = [];
  try {
    products = (await db().listProducts()).map((p) => ({
      url: `${site.url}/shop/${p.slug}`,
      lastModified: new Date(p.created_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.images.map((i) => i.url),
    }));
  } catch {
    /* data store unavailable at build time */
  }
  return [...pages, ...products];
}
