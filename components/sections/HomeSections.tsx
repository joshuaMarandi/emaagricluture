import Link from "next/link";
import { ArrowRight, Cpu, Factory, Leaf, Plane, Quote, Sprout, Tractor, Users } from "lucide-react";
import type { EditableContent } from "@/content/en";
import type { Partner, ProductWithDetails } from "@/lib/data/types";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductCard } from "@/components/shop/ProductCard";

const PILLAR_ICONS = { agritech: Cpu, sustainable: Sprout, education: Users } as const;

export function Pillars({ pillars }: { pillars: EditableContent["pillars"] }) {
  return (
    <section className="section-y" aria-labelledby="pillars-title">
      <div className="container-ema">
        <SectionHeading
          eyebrow="How we farm"
          title="Three pillars of our farming"
          intro="Modern tools, responsible practice and shared knowledge — the foundation of everything we grow."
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
                    Join a programme <ArrowRight className="size-4" aria-hidden />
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

export function FeaturedProducts({ products }: { products: ProductWithDetails[] }) {
  if (!products.length) return null;
  return (
    <section className="section-y" aria-labelledby="featured-title">
      <div className="container-ema">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading eyebrow="From our facility" title="Featured products" intro="Processed and packed in Tanzania, delivered to your door." />
          <Reveal>
            <Link href="/shop" className="btn btn-ghost">
              Shop all products <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Reveal>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.slice(0, 4).map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: Tractor, title: "Farm", body: "We grow on our own land and with partner farmers, using agritech and sustainable practice." },
  { icon: Factory, title: "Process", body: "Sorting, drying, grading and packing in a clean, modern facility — to export standard." },
  { icon: Plane, title: "Export", body: "By air and sea to buyers worldwide, with full documentation and traceability." },
];

export function HowItWorks() {
  return (
    <section className="section-y relative overflow-hidden bg-forest-deep text-white" aria-labelledby="how-title">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-0 size-[36rem] rounded-full bg-leaf/20 blur-3xl" />
        <div className="absolute -right-40 bottom-0 size-[30rem] rounded-full bg-gold/15 blur-3xl" />
      </div>
      <div className="container-ema relative">
        <Reveal className="max-w-3xl">
          <p className="eyebrow !text-leaf-300">How it works</p>
          <h2 id="how-title" className="mt-3 font-display text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
            One chain, one standard — from seed to shipment.
          </h2>
        </Reveal>
        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} as="li" delay={i * 0.12} className="relative rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-7 backdrop-blur">
              <div className="flex items-center gap-4">
                <span className="grid size-12 place-items-center rounded-2xl bg-leaf text-forest-deep">
                  <s.icon className="size-6" aria-hidden />
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-300">Step 0{i + 1}</span>
              </div>
              <h3 className="mt-6 font-display text-3xl">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-white/70">{s.body}</p>
              {i < STEPS.length - 1 && (
                <span aria-hidden className="absolute -right-5 top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-gold text-forest-deep md:grid">
                  →
                </span>
              )}
            </Reveal>
          ))}
        </ol>
        <Reveal className="mt-10 flex flex-wrap gap-3">
          <Link href="/services" className="btn btn-gold">
            Explore our services <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href="/wholesale" className="btn border border-white/25 text-white hover:bg-white/10">
            Wholesale &amp; export inquiry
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

export function PartnersStrip({ partners }: { partners: Partner[] }) {
  if (!partners.length) return null;
  const loop = [...partners, ...partners];
  return (
    <section className="section-y overflow-hidden" aria-labelledby="partners-title">
      <div className="container-ema">
        <SectionHeading align="center" eyebrow="Partnerships" title="Growing together with our partners" />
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
          Become a partner <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function Testimonials({ items }: { items: EditableContent["testimonials"] }) {
  return (
    <section className="section-y bg-mist/60" aria-labelledby="testimonials-title">
      <div className="container-ema">
        <SectionHeading eyebrow="Kind words" title="Trusted from field to market" />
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

export function FinalCta({ cta }: { cta: EditableContent["cta"] }) {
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
              Shop products <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/wholesale" className="btn btn-ghost">
              Wholesale &amp; export
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
