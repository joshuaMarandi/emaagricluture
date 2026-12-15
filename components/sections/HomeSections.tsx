import Link from "@/components/i18n/Link";
import { ArrowRight, Ban, Cpu, Factory, Leaf, Plane, Quote, ScanSearch, Sprout, Tractor, Users } from "lucide-react";
import type { Dictionary, EditableContent } from "@/content/en";
import type { Partner, ProductWithDetails } from "@/lib/data/types";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductCard } from "@/components/shop/ProductCard";

const ORGANIC_ICONS = [Ban, Sprout, Leaf, ScanSearch];

/** Organic promise: the first thing after the 3D story. */
export function Organic({ t }: { t: Dictionary }) {
  const o = t.organic;
  return (
    <section className="section-y relative overflow-hidden" aria-labelledby="organic-title">
      <div aria-hidden className="pointer-events-none absolute -left-32 top-10 size-[28rem] rounded-full bg-leaf-100/70 blur-3xl" />
      <div className="container-ema relative grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-leaf-200 bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-leaf-700 shadow-soft">
            <Leaf className="size-4" aria-hidden /> {o.eyebrow}
          </span>
          <h2 id="organic-title" className="display mt-5 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
            {o.title}
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/80">{o.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className="btn btn-primary">
              {t.home.shopProducts} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
            <Link href="/services" className="btn btn-ghost">
              {o.learnMore}
            </Link>
          </div>
        </Reveal>
        <ul className="grid gap-4 sm:grid-cols-2">
          {o.points.map((pt, i) => {
            const Icon = ORGANIC_ICONS[i] ?? Leaf;
            return (
              <Reveal key={pt.title} as="li" delay={i * 0.08} className="card-soft !rounded-[1.75rem] p-6">
                <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-leaf to-leaf-700 text-white shadow-lift">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-5 font-display text-2xl text-forest-deep">{pt.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{pt.body}</p>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const PILLAR_ICONS = { agritech: Cpu, sustainable: Sprout, education: Users } as const;

export function Pillars({ pillars, t }: { pillars: EditableContent["pillars"]; t: Dictionary }) {
  return (
    <section className="section-y" aria-labelledby="pillars-title">
      <div className="container-ema">
        <SectionHeading
          eyebrow={t.home.pillarsEyebrow}
          title={t.home.pillarsTitle}
          intro={t.home.pillarsIntro}
        />
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {pillars.map((p, i) => {
            const Icon = PILLAR_ICONS[p.key as keyof typeof PILLAR_ICONS] ?? Leaf;
            return (
              <Reveal key={p.key} delay={i * 0.1} as="article" className="card-soft shine group relative flex flex-col overflow-hidden !rounded-[2rem] p-7 sm:p-9">
                <div aria-hidden className="absolute -right-16 -top-16 size-48 rounded-full bg-leaf-100 opacity-70 transition-transform duration-700 group-hover:scale-125" />
                <div className="relative flex items-center justify-between">
                  <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-leaf to-leaf-700 text-white shadow-lift">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="font-display text-5xl text-leaf-200">0{i + 1}</span>
                </div>
                <h3 className="display relative mt-7 text-3xl">{p.title}</h3>
                <p className="relative mt-3 text-[1.05rem] leading-relaxed text-ink/80">{p.lead}</p>
                <ul className="relative mt-6 space-y-4 border-t border-line pt-6">
                  {p.points.map((pt) => (
                    <li key={pt.title} className="flex gap-3">
                      <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-gold" />
                      <div>
                        <p className="font-semibold text-forest-deep">{pt.title}</p>
                        <p className="text-sm leading-relaxed text-muted">{pt.body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                {p.key === "education" && (
                  <Link href="/community" className="relative mt-6 inline-flex items-center gap-2 text-sm font-semibold text-forest hover:gap-3">
                    {t.home.joinProgramme} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                )}
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FeaturedProducts({ products, t }: { products: ProductWithDetails[]; t: Dictionary }) {
  if (!products.length) return null;
  return (
    <section className="section-y" aria-labelledby="featured-title">
      <div className="container-ema">
        <SectionHeading eyebrow={t.home.featuredEyebrow} title={t.home.featuredTitle} intro={t.home.featuredIntro} />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.slice(0, 4).map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-10 text-center">
          <Link href="/shop" className="btn btn-primary">
            {t.home.shopAll} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

const STEP_ICONS = [Tractor, Factory, Plane];

export function HowItWorks({ t }: { t: Dictionary }) {
  const STEPS = t.home.steps.map((s, i) => ({ ...s, icon: STEP_ICONS[i] ?? Leaf }));
  return (
    <section className="section-y relative overflow-hidden bg-forest-deep text-white" aria-labelledby="how-title">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 size-[36rem] rounded-full bg-leaf/20 blur-3xl" />
        <div className="absolute -right-40 bottom-0 size-[30rem] rounded-full bg-gold/15 blur-3xl" />
      </div>
      <div className="container-ema relative">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="eyebrow !text-leaf-300">{t.home.howEyebrow}</p>
          <h2 id="how-title" className="mt-3 font-display text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
            {t.home.howTitle}
          </h2>
        </Reveal>
        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} as="li" delay={i * 0.12} className="relative rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-7 backdrop-blur">
              <div className="flex items-center gap-4">
                <span className="grid size-12 place-items-center rounded-2xl bg-leaf text-forest-deep">
                  <s.icon className="size-6" aria-hidden />
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-300">
                  {t.home.step} 0{i + 1}
                </span>
              </div>
              <h3 className="mt-6 font-display text-3xl">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-white/70">{s.body}</p>
              {i < STEPS.length - 1 && (
                <span aria-hidden className="absolute -end-5 top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-gold rtl:-scale-x-100 text-forest-deep md:grid">
                  →
                </span>
              )}
            </Reveal>
          ))}
        </ol>
        <Reveal className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/services" className="btn btn-gold">
            {t.home.exploreServices} <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href="/wholesale" className="btn border border-white/25 text-white hover:bg-white/10">
            {t.home.wholesaleInquiry}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

export function PartnerLogo({ partner }: { partner: Partner }) {
  const initials = partner.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 3);
  return (
    <div className="flex h-20 items-center gap-3 rounded-2xl border border-line bg-white px-5 shadow-soft">
      {partner.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={partner.logo_url} alt={partner.name} className="max-h-10 w-auto object-contain" loading="lazy" />
      ) : (
        <>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-leaf-100 font-display text-sm font-semibold text-forest">
            {initials}
          </span>
          <span className="text-sm font-semibold leading-tight text-forest-deep">{partner.name}</span>
        </>
      )}
    </div>
  );
}

export function PartnersStrip({ partners, t }: { partners: Partner[]; t: Dictionary }) {
  if (!partners.length) return null;
  const loop = [...partners, ...partners];
  return (
    <section className="section-y overflow-hidden" aria-labelledby="partners-title">
      <div className="container-ema">
        <SectionHeading align="center" eyebrow={t.home.partnersEyebrow} title={t.home.partnersTitle} />
      </div>
      <div className="group relative mt-12 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
        <ul className="flex w-max animate-[marquee_40s_linear_infinite] gap-4 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {loop.map((p, i) => (
            <li key={`${p.id}-${i}`} aria-hidden={i >= partners.length}>
              <PartnerLogo partner={p} />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-10 text-center">
        <Link href="/partners#become-a-partner" className="btn btn-ghost">
          {t.home.becomePartner} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function Testimonials({ items, t }: { items: EditableContent["testimonials"]; t: Dictionary }) {
  return (
    <section className="section-y bg-mist/60" aria-labelledby="testimonials-title">
      <div className="container-ema">
        <SectionHeading eyebrow={t.home.testimonialsEyebrow} title={t.home.testimonialsTitle} />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {items.map((t, i) => (
            <Reveal key={i} delay={i * 0.1} as="article" className="card-soft flex flex-col !rounded-[1.75rem] p-7">
              <Quote className="size-8 text-gold" aria-hidden />
              <blockquote className="mt-4 flex-1 font-display text-xl leading-snug text-forest-deep">“{t.quote}”</blockquote>
              <footer className="mt-6 border-t border-line pt-4 text-sm">
                <p className="font-semibold text-ink">{t.name}</p>
                <p className="text-muted">{t.org}</p>
              </footer>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ cta, t }: { cta: EditableContent["cta"]; t: Dictionary }) {
  return (
    <section className="pb-[var(--ema-section-y)]">
      <div className="container-ema">
        <Reveal className="shine relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-leaf-100 via-cream to-gold-soft px-6 py-14 text-center shadow-lift sm:px-14 sm:py-20">
          <div aria-hidden className="absolute -left-20 -top-20 size-72 rounded-full bg-leaf-300/40 blur-3xl" />
          <div aria-hidden className="absolute -bottom-24 -right-10 size-72 rounded-full bg-gold/25 blur-3xl" />
          <h2 className="display relative mx-auto max-w-3xl text-4xl sm:text-5xl">{cta.title}</h2>
          <p className="relative mx-auto mt-5 max-w-xl text-lg text-muted">{cta.body}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="btn btn-primary">
              {t.home.shopProducts} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/wholesale" className="btn btn-ghost">
              {t.home.wholesaleExport}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
