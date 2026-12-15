import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { ChevronLeft, Leaf, MapPin, ShieldCheck, Truck, Sprout } from "lucide-react";
import { db } from "@/lib/data";
import { AddToCart } from "@/components/shop/AddToCart";
import { ProductArt } from "@/components/shop/ProductArt";
import { OrganicBadge } from "@/components/shop/OrganicBadge";
import { ProductCard } from "@/components/shop/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { productJsonLd } from "@/lib/seo";
import { getShippingSettings } from "@/lib/shipping-store";
import { fmt, getDictionary, langOf } from "@/lib/i18n";
import { Price } from "@/components/i18n/I18nProvider";
import { rich } from "@/components/i18n/T";

export const revalidate = 60;

export async function generateMetadata({ params }: PageProps<"/[lang]/shop/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  const p = await db().getProductBySlug(slug);
  if (!p) return { title: getDictionary(lang).meta.productNotFound };
  return {
    title: p.name,
    description: p.short_description,
    openGraph: { title: p.name, description: p.short_description, images: p.images[0] ? [p.images[0].url] : undefined },
  };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/shop/[slug]">) {
  const { slug } = await params;
  const dict = getDictionary(await langOf(params));
  const t = dict.product;
  const organic = dict.organic;
  const product = await db().getProductBySlug(slug);
  if (!product) notFound();
  const related = (await db().listProducts({ category: product.category?.slug })).filter((p) => p.id !== product.id).slice(0, 4);
  const minPrice = Math.min(...product.variants.map((v) => v.price));
  const { freeThreshold } = await getShippingSettings();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            productJsonLd({
              name: product.name,
              description: product.short_description,
              slug: product.slug,
              images: product.images.map((i) => i.url),
              price: minPrice,
              inStock: product.variants.some((v) => v.stock > 0),
              sku: product.variants[0]?.sku ?? undefined,
            }),
          ),
        }}
      />
      <section className="pb-16 pt-28 sm:pt-32">
        <div className="container-ema">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm">
            <Link href="/shop" className="inline-flex items-center gap-1 text-muted hover:text-forest-deep">
              <ChevronLeft className="size-4" aria-hidden /> {t.back}
            </Link>
          </nav>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-mist shadow-soft">
                {product.images[0] ? (
                  <Image src={product.images[0].url} alt={product.images[0].alt || product.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
                ) : (
                  <ProductArt art={product.art} name={product.name} label={fmt(t.packaging, { name: product.name })} className="h-full w-full" />
                )}
              </div>
              {product.images.length > 1 && (
                <ul className="mt-4 grid grid-cols-4 gap-3">
                  {product.images.slice(1, 5).map((img) => (
                    <li key={img.id} className="relative aspect-square overflow-hidden rounded-2xl bg-mist">
                      <Image src={img.url} alt={img.alt || product.name} fill sizes="120px" className="object-cover" />
                    </li>
                  ))}
                </ul>
              )}
            </Reveal>
            <Reveal delay={0.1}>
              <div className="flex flex-wrap items-center gap-3">
                {product.category && <p className="eyebrow">{product.category.name}</p>}
                <OrganicBadge label={organic.badge} />
              </div>
              <h1 className="display mt-3 text-4xl sm:text-5xl">{product.name}</h1>
              {product.origin && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted">
                  <MapPin className="size-4 text-leaf-600" aria-hidden /> {product.origin}
                </p>
              )}
              <p className="mt-5 text-lg leading-relaxed text-ink/80">{product.short_description}</p>
              <div className="mt-6 flex gap-3 rounded-2xl border border-leaf-200 bg-leaf-50 p-4">
                <Sprout className="mt-0.5 size-5 shrink-0 text-leaf-700" aria-hidden />
                <div>
                  <p className="font-semibold text-forest-deep">{organic.productTitle}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink/75">{organic.productBody}</p>
                </div>
              </div>
              <div className="mt-8">
                <AddToCart product={product} />
              </div>
              <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-sm sm:grid-cols-3">
                <li className="flex items-center gap-2">
                  <Truck className="size-5 shrink-0 text-leaf-600" aria-hidden /> <span>{freeThreshold > 0 ? rich(t.freeDelivery, { amount: <Price tzs={freeThreshold} /> }) : t.deliveryTz}</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="size-5 shrink-0 text-leaf-600" aria-hidden /> {t.secure}
                </li>
                <li className="flex items-center gap-2">
                  <Leaf className="size-5 shrink-0 text-leaf-600" aria-hidden /> {t.grown}
                </li>
              </ul>
              <div className="mt-8">
                <h2 className="font-display text-2xl text-forest-deep">{t.about}</h2>
                <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{product.description}</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section-y bg-mist/60">
          <div className="container-ema">
            <h2 className="display text-3xl sm:text-4xl">{t.related}</h2>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
