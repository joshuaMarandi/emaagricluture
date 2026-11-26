import type { Metadata } from "next";
import { Handshake } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LeadForm } from "@/components/forms/LeadForm";
import { PartnerLogo } from "@/components/sections/HomeSections";
import { PARTNER_TYPES } from "@/lib/validation";
import { db, safeRead } from "@/lib/data";

export const metadata: Metadata = {
  title: "Partners",
  description: "Farmers, processors, buyers, logistics providers and investors growing together with EMA Agriculture.",
};
export const revalidate = 300;

export default async function PartnersPage() {
  const partners = await safeRead("partners", () => db().listPartners(), []);
  return (
    <>
      <PageHero
        eyebrow="Partnerships"
        title="Stronger together, from soil to shelf."
        intro="We work with farmer cooperatives, logistics providers, technology partners, buyers and development organisations to build a fair, efficient value chain."
      />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema">
          <h2 className="sr-only">Current partners</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 0.05}>
                <div className="card-soft p-4">
                  <PartnerLogo partner={p} />
                  {p.description && <p className="mt-3 px-1 text-sm text-muted">{p.description}</p>}
                  {p.website && (
                    <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block px-1 text-sm font-semibold text-forest">
                      Visit website →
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
              eyebrow="Become a partner"
              title="Let's grow something together"
              intro="Whether you farm, buy, move, fund or innovate — tell us what you have in mind."
            />
            <Reveal className="mx-auto mt-8 flex max-w-xl items-center gap-4 rounded-2xl border border-leaf-200 bg-white p-5 text-left">
              <Handshake className="size-10 shrink-0 text-leaf-600" aria-hidden />
              <p className="text-sm text-muted">We reply to every partnership enquiry within two business days.</p>
            </Reveal>
          </div>
          <Reveal className="card-soft mx-auto w-full max-w-3xl p-6 sm:p-8">
            <LeadForm
              kind="partner"
              submitLabel="Send partnership enquiry"
              fields={[
                { name: "name", label: "Your name", required: true, autoComplete: "name" },
                { name: "company", label: "Organisation", required: true, autoComplete: "organization" },
                { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
                { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
                { name: "country", label: "Country", autoComplete: "country-name" },
                { name: "type", label: "Partnership type", type: "select", options: PARTNER_TYPES, required: true },
                { name: "message", label: "Tell us about the partnership", type: "textarea", required: true },
              ]}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
