import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { ArrowRight, Factory, Handshake, PackageCheck, Plane, Ship, Tractor } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.services;
  return { title: t.title, description: t.description };
}

const SERVICE_META = [
  { id: "farming", icon: Tractor, href: "/community" },
  { id: "processing", icon: Factory, href: "/shop" },
  { id: "exporting", icon: Plane, href: "/wholesale" },
  { id: "importing", icon: Ship, href: "/wholesale?direction=import" },
  { id: "partnerships", icon: Handshake, href: "/partners#become-a-partner" },
];

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const t = getDictionary(await langOf(params)).services;
  const SERVICES = SERVICE_META.map((m, i) => ({ ...m, ...t.items[i], cta: { href: m.href, label: t.items[i].cta } }));
  return (
    <>
      <PageHero
        eyebrow={t.eyebrow}
        title={t.title}
        intro={t.intro}
      >
        <nav aria-label={t.eyebrow} className="mt-8 flex flex-wrap justify-center gap-2">
          {SERVICES.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-forest-deep hover:border-leaf-400">
              {s.title}
            </a>
          ))}
        </nav>
      </PageHero>

      <div className="container-ema space-y-8 pb-[var(--ema-section-y)]">
        {SERVICES.map((s, i) => (
          <Reveal key={s.id} as="section" className="scroll-mt-28">
            <div id={s.id} className="card-soft shine grid gap-8 overflow-hidden !rounded-[2rem] p-7 sm:p-10 lg:grid-cols-[auto_1fr_1fr] lg:items-start">
              <div className="flex items-center gap-4 lg:flex-col lg:items-start">
                <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-leaf to-leaf-700 text-white shadow-lift">
                  <s.icon className="size-7" aria-hidden />
                </span>
                <span className="font-display text-5xl text-leaf-200">0{i + 1}</span>
              </div>
              <div>
                <h2 className="display text-4xl">{s.title}</h2>
                <p className="mt-3 text-lg leading-relaxed text-ink/80">{s.lead}</p>
                <Link href={s.cta.href} className="mt-6 inline-flex items-center gap-2 font-semibold text-forest hover:gap-3">
                  {s.cta.label} <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
              <ul className="grid gap-3">
                {s.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 rounded-2xl bg-mist/70 px-4 py-3">
                    <PackageCheck className="mt-0.5 size-5 shrink-0 text-leaf-600" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
    </>
  );
}
