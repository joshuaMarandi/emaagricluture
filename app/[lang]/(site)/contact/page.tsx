import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { LeadForm } from "@/components/forms/LeadForm";
import { site } from "@/lib/site";
import { fmt, getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.contact;
  return { title: t.title, description: t.description };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const d = getDictionary(await langOf(params));
  const t = d.contact;
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t.whatsappGreeting)}`;
  const { lat, lng } = site.geo;
  const bbox = `${lng - 0.06},${lat - 0.04},${lng + 0.06},${lat + 0.04}`;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} intro={t.intro} />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            {[
              { icon: Phone, label: d.common.phone, value: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}` },
              { icon: MessageCircle, label: "WhatsApp", value: t.chatWithUs, href: wa, external: true },
              { icon: Mail, label: d.common.email, value: site.email, href: `mailto:${site.email}` },
              { icon: MapPin, label: t.address, value: `${site.address.street}, ${site.address.city}, ${site.address.country}` },
              { icon: Clock, label: t.hours, value: t.hoursValue },
            ].map((c, i) => (
              <Reveal key={c.label} delay={i * 0.05}>
                {c.href ? (
                  <a
                    href={c.href}
                    {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="card-soft flex items-center gap-4 p-5 transition hover:border-leaf-300"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-leaf-100 text-forest">
                      <c.icon className="size-5" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-leaf-700">{c.label}</span>
                      <span className="font-semibold text-forest-deep">{c.value}</span>
                    </span>
                  </a>
                ) : (
                  <div className="card-soft flex items-center gap-4 p-5">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-leaf-100 text-forest">
                      <c.icon className="size-5" aria-hidden />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-leaf-700">{c.label}</span>
                      <span className="font-semibold text-forest-deep">{c.value}</span>
                    </span>
                  </div>
                )}
              </Reveal>
            ))}
            <Reveal className="flex flex-wrap gap-2 pt-2">
              {Object.entries(site.socials).map(([k, href]) => (
                <a key={k} href={href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium capitalize text-forest-deep hover:border-leaf-400">
                  {k === "x" ? "X (Twitter)" : k}
                </a>
              ))}
            </Reveal>
          </div>

          <div className="space-y-8">
            <Reveal className="card-soft p-6 sm:p-8">
              <h2 className="display mb-6 text-3xl">{t.sendMessage}</h2>
              <LeadForm
                kind="contact"
                fields={[
                  { name: "name", label: t.fields.name, required: true, autoComplete: "name" },
                  { name: "email", label: d.common.email, type: "email", required: true, autoComplete: "email" },
                  { name: "phone", label: d.common.phone, type: "tel", autoComplete: "tel" },
                  { name: "subject", label: t.fields.subject },
                  { name: "message", label: t.fields.message, type: "textarea", required: true },
                ]}
              />
            </Reveal>
            <Reveal className="overflow-hidden rounded-[1.5rem] border border-line shadow-soft">
              <iframe
                title={fmt(t.mapOf, { place: site.address.city })}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`}
                className="h-80 w-full"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
