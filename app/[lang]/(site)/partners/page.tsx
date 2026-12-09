import type { Metadata } from "next";
import { Handshake } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LeadForm } from "@/components/forms/LeadForm";
import { PartnerLogo } from "@/components/sections/HomeSections";
import { PARTNER_TYPES } from "@/lib/validation";
import { db, safeRead } from "@/lib/data";
import { getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/partners">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.partners;
  return { title: t.title, description: t.description };
}
export const revalidate = 300;

export default async function PartnersPage({ params }: PageProps<"/[lang]/partners">) {
  const d = getDictionary(await langOf(params));
  const t = d.partners;
  const partners = await safeRead("partners", () => db().listPartners(), []);
  return (
    <>
      <PageHero
        eyebrow={t.eyebrow}
        title={t.title}
        intro={t.intro}
      />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema">
          <h2 className="sr-only">{t.current}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 0.05}>
                <div className="card-soft p-4">
                  <PartnerLogo partner={p} />
                  {p.description && <p className="mt-3 px-1 text-sm text-muted">{p.description}</p>}
                  {p.website && (
                    <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block px-1 text-sm font-semibold text-forest">
                      {t.visit}
                    </a>
                  )}
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section id="become-a-partner" className="section-y scroll-mt-24 bg-mist/60">
        <div className="container-ema grid gap-10">
          <div>
            <SectionHeading
              eyebrow={t.formEyebrow}
              title={t.formTitle}
              intro={t.formIntro}
            />
            <Reveal className="mx-auto mt-8 flex max-w-xl items-center gap-4 rounded-2xl border border-leaf-200 bg-white p-5 text-start">
              <Handshake className="size-10 shrink-0 text-leaf-600" aria-hidden />
              <p className="text-sm text-muted">{t.reply}</p>
            </Reveal>
          </div>
          <Reveal className="card-soft mx-auto w-full max-w-3xl p-6 sm:p-8">
            <LeadForm
              kind="partner"
              submitLabel={t.submit}
              fields={[
                { name: "name", label: t.fields.name, required: true, autoComplete: "name" },
                { name: "company", label: t.fields.organisation, required: true, autoComplete: "organization" },
                { name: "email", label: d.common.email, type: "email", required: true, autoComplete: "email" },
                { name: "phone", label: d.common.phone, type: "tel", autoComplete: "tel" },
                { name: "country", label: t.fields.country, autoComplete: "country-name" },
                { name: "type", label: t.fields.type, type: "select", options: PARTNER_TYPES.map((v) => ({ value: v, label: d.options.partnerTypes[v] })), required: true },
                { name: "message", label: t.fields.message, type: "textarea", required: true },
              ]}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
