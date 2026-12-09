import type { Metadata } from "next";
import { BookOpen, Cpu, Sprout, TrendingUp, Users } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LeadForm } from "@/components/forms/LeadForm";
import { AGE_GROUPS, GENDERS, PROGRAMS } from "@/lib/validation";
import { TZ_REGIONS } from "@/lib/delivery";
import { getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/community">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.community;
  return { title: t.title, description: t.description };
}

const PROGRAM_ICONS = [Cpu, Sprout, TrendingUp, Users, BookOpen];

export default async function CommunityPage({ params }: PageProps<"/[lang]/community">) {
  const d = getDictionary(await langOf(params));
  const t = d.community;
  const PROGRAM_INFO = t.programs.map((p, i) => ({ ...p, icon: PROGRAM_ICONS[i] ?? Sprout }));
  return (
    <>
      <PageHero
        eyebrow={t.eyebrow}
        title={t.title}
        intro={t.intro}
      />

      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROGRAM_INFO.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.06} className="card-soft p-7">
                <span className="grid size-12 place-items-center rounded-2xl bg-leaf-100 text-forest">
                  <p.icon className="size-6" aria-hidden />
                </span>
                <h2 className="mt-5 font-display text-2xl text-forest-deep">{p.title}</h2>
                <p className="mt-2 text-muted">{p.body}</p>
              </Reveal>
            ))}
            <Reveal delay={0.3} className="flex flex-col justify-center rounded-[1.25rem] bg-forest-deep p-7 text-white">
              <p className="font-display text-3xl">{t.freeTitle}</p>
              <p className="mt-2 text-white/70">{t.freeBody}</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="sign-up" className="section-y scroll-mt-24 bg-mist/60">
        <div className="container-ema grid gap-10">
          <SectionHeading
            eyebrow={t.formEyebrow}
            title={t.formTitle}
            intro={t.formIntro}
          />
          <Reveal className="card-soft mx-auto w-full max-w-3xl p-6 sm:p-8">
            <LeadForm
              kind="education"
              submitLabel={t.submit}
              successTitle={t.successTitle}
              successBody={t.successBody}
              fields={[
                { name: "name", label: t.fields.name, required: true, autoComplete: "name" },
                { name: "phone", label: d.common.phone, type: "tel", required: true, autoComplete: "tel", placeholder: "0754 123 456" },
                { name: "email", label: t.fields.emailOptional, type: "email", autoComplete: "email" },
                { name: "region", label: t.fields.region, type: "select", options: TZ_REGIONS, placeholder: t.fields.regionPlaceholder },
                { name: "ageGroup", label: t.fields.ageGroup, type: "select", options: AGE_GROUPS },
                { name: "gender", label: t.fields.gender, type: "select", options: GENDERS.map((g) => ({ value: g, label: d.options.genders[g] })) },
                { name: "program", label: t.fields.program, type: "select", options: PROGRAMS.map((p) => ({ value: p, label: d.options.programs[p] })), required: true, span: 2, placeholder: t.fields.programPlaceholder },
                { name: "message", label: t.fields.message, type: "textarea", rows: 4 },
              ]}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
