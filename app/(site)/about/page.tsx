import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, Factory, Handshake, Leaf, ShieldCheck, Sprout, Target, Truck, Wheat } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getDictionary } from "@/lib/i18n";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: "EMA Agriculture Ltd is a Tanzanian agribusiness producing and supplying high quality agricultural products to local and international markets.",
};

const VALUE_ICONS = [ShieldCheck, Leaf, Handshake];
const PROCESS_ICONS = [Sprout, Wheat, Factory, Truck];

/** PLACEHOLDER team — replace names, roles and photos with the real team. */
const TEAM = [
  { role: "Managing Director", name: "To be confirmed" },
  { role: "Head of Farm Operations", name: "To be confirmed" },
  { role: "Processing & Quality Lead", name: "To be confirmed" },
  { role: "Export & Partnerships", name: "To be confirmed" },
];

export default function AboutPage() {
  const a = getDictionary().about;
  return (
    <>
      <PageHero
        eyebrow="About EMA Agriculture Ltd"
        title="Nurturing nature, delivering value."
        intro={a.intro}
        aside={
          <div className="glass rounded-[2rem] p-7">
            <p className="font-display text-2xl leading-snug text-forest-deep">“{a.partner}”</p>
            <p className="mt-4 text-sm text-muted">
              {site.address.city}, {site.address.country}
            </p>
          </div>
        }
      />

      <section className="section-y pt-0">
        <div className="container-ema grid gap-6 md:grid-cols-2">
          {[
            { icon: Target, title: "Our mission", body: a.mission },
            { icon: Eye, title: "Our vision", body: a.vision },
          ].map((m, i) => (
            <Reveal key={m.title} delay={i * 0.1} className="card-soft shine relative overflow-hidden !rounded-[2rem] p-8 sm:p-10">
              <span className="grid size-14 place-items-center rounded-2xl bg-leaf-100 text-forest">
                <m.icon className="size-6" aria-hidden />
              </span>
              <h2 className="display mt-6 text-3xl">{m.title}</h2>
              <p className="mt-3 text-lg leading-relaxed text-ink/80">{m.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section-y bg-mist/60">
        <div className="container-ema">
          <SectionHeading eyebrow="What we stand for" title="Our values" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {a.values.map((v, i) => {
              const Icon = VALUE_ICONS[i] ?? Leaf;
              return (
                <Reveal key={v.title} delay={i * 0.1} className="card-soft p-7">
                  <Icon className="size-8 text-leaf-600" aria-hidden />
                  <h3 className="mt-5 font-display text-2xl text-forest-deep">{v.title}</h3>
                  <p className="mt-2 text-muted">{v.body}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-y">
        <div className="container-ema grid gap-14 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Why partner with us?" title="Quality you can build a business on" />
            <ul className="mt-8 space-y-4">
              {a.why.map((w, i) => (
                <Reveal as="li" key={w} delay={i * 0.06} className="flex items-start gap-3 text-lg">
                  <CheckCircle2 className="mt-1 size-5 shrink-0 text-leaf-600" aria-hidden />
                  {w}
                </Reveal>
              ))}
            </ul>
          </div>
          <div>
            <SectionHeading eyebrow="Our process" title="From sourcing to delivery" />
            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {a.process.map((p, i) => {
                const Icon = PROCESS_ICONS[i] ?? Leaf;
                return (
                  <Reveal as="li" key={p.title} delay={i * 0.08} className="card-soft p-6">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-full bg-forest text-white">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="text-xs font-bold uppercase tracking-[0.2em] text-leaf-700">0{i + 1}</span>
                    </div>
                    <h3 className="mt-4 font-display text-xl text-forest-deep">{p.title}</h3>
                    <p className="mt-1 text-sm text-muted">{p.body}</p>
                  </Reveal>
                );
              })}
            </ol>
            <Reveal className="mt-6 rounded-2xl border border-leaf-200 bg-leaf-50 p-6">
              <h3 className="font-semibold text-forest-deep">Our commitment</h3>
              <p className="mt-1 text-muted">{a.commitment}</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section-y bg-mist/60">
        <div className="container-ema">
          <SectionHeading eyebrow="The people behind EMA" title="Our team" intro="Farmers, engineers, quality specialists and trade experts working as one." />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((t, i) => (
              <Reveal key={t.role} delay={i * 0.08} className="card-soft overflow-hidden">
                <div className="grid aspect-[4/5] place-items-center bg-gradient-to-br from-leaf-100 to-gold-soft">
                  <span className="grid size-24 place-items-center rounded-full bg-white/80 font-display text-3xl text-leaf-700 shadow-soft">EMA</span>
                </div>
                <div className="p-5">
                  <p className="font-display text-xl text-forest-deep">{t.name}</p>
                  <p className="text-sm text-muted">{t.role}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-12 flex flex-wrap gap-3">
            <Link href="/services" className="btn btn-primary">
              What we do <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/contact" className="btn btn-ghost">
              Get in touch
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
