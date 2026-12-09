import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { ArrowRight, CheckCircle2, Eye, Factory, Handshake, Leaf, ShieldCheck, Sprout, Target, Truck, Wheat } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getDictionary, langOf } from "@/lib/i18n";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.about;
  return { title: t.title, description: t.description };
}

const VALUE_ICONS = [ShieldCheck, Leaf, Handshake];
const PROCESS_ICONS = [Sprout, Wheat, Factory, Truck];


/** PLACEHOLDER team — replace names, roles and photos with the real team (roles are in the dictionaries). */
export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const a = getDictionary(await langOf(params)).about;
  const TEAM = a.team.map((role) => ({ role, name: a.tbc }));
  return (
    <>
      <PageHero
        eyebrow={a.eyebrow}
        title={a.title}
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
            { icon: Target, title: a.missionTitle, body: a.mission },
            { icon: Eye, title: a.visionTitle, body: a.vision },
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
          <SectionHeading eyebrow={a.valuesEyebrow} title={a.valuesTitle} />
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
            <SectionHeading eyebrow={a.whyEyebrow} title={a.whyTitle} />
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
            <SectionHeading eyebrow={a.processEyebrow} title={a.processTitle} />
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
              <h3 className="font-semibold text-forest-deep">{a.commitmentTitle}</h3>
              <p className="mt-1 text-muted">{a.commitment}</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section-y bg-mist/60">
        <div className="container-ema">
          <SectionHeading eyebrow={a.teamEyebrow} title={a.teamTitle} intro={a.teamIntro} />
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
              {a.whatWeDo} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/contact" className="btn btn-ghost">
              {a.getInTouch}
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
