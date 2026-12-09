import type { Metadata } from "next";
import { FileCheck2, Globe2, PackageOpen, Ship } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { LeadForm } from "@/components/forms/LeadForm";
import { INCOTERMS, UNITS } from "@/lib/validation";
import { getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/wholesale">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.wholesale;
  return { title: t.title, description: t.description };
}

const PRODUCTS = ["Avocados (Hass)", "Cashew nuts", "Coffee (Arabica)", "Spices", "Tea", "Vanilla", "Dried fruits", "Fresh fruits", "Other / multiple"] as const;
const BENEFIT_ICONS = [PackageOpen, FileCheck2, Ship, Globe2];

export default async function WholesalePage({ params, searchParams }: PageProps<"/[lang]/wholesale">) {
  const d = getDictionary(await langOf(params));
  const t = d.wholesale;
  const f = t.fields;
  const { direction } = await searchParams;
  return (
    <>
      <PageHero
        eyebrow={t.eyebrow}
        title={t.title}
        intro={t.intro}
      />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema grid gap-10 lg:grid-cols-[1fr_1.5fr]">
          <div className="space-y-4">
            {t.benefits.map((x, i) => ({ ...x, icon: BENEFIT_ICONS[i] ?? Globe2 })).map((b, i) => (
              <Reveal key={b.title} delay={i * 0.06} className="card-soft flex gap-4 p-5">
                <b.icon className="mt-1 size-6 shrink-0 text-leaf-600" aria-hidden />
                <div>
                  <h2 className="font-semibold text-forest-deep">{b.title}</h2>
                  <p className="text-sm text-muted">{b.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="card-soft p-6 sm:p-8">
            <LeadForm
              kind="wholesale"
              submitLabel={t.submit}
              successTitle={t.successTitle}
              successBody={t.successBody}
              initial={{ direction: direction === "import" ? "import" : "export" }}
              fields={[
                {
                  name: "direction",
                  label: f.direction,
                  type: "radio",
                  options: [
                    { value: "export", label: f.export },
                    { value: "import", label: f.import },
                  ],
                },
                { name: "name", label: f.name, required: true, autoComplete: "name" },
                { name: "company", label: f.company, required: true, autoComplete: "organization" },
                { name: "email", label: f.email, type: "email", required: true, autoComplete: "email" },
                { name: "phone", label: f.phone, type: "tel", autoComplete: "tel" },
                { name: "product", label: f.product, type: "select", options: PRODUCTS.map((v) => ({ value: v, label: d.options.products[v] })), required: true },
                { name: "country", label: f.country, required: true, autoComplete: "country-name" },
                { name: "quantity", label: f.quantity, required: true, placeholder: f.quantityPlaceholder },
                { name: "unit", label: f.unit, type: "select", options: UNITS.map((v) => ({ value: v, label: d.options.units[v] })), required: true },
                { name: "incoterms", label: f.incoterms, type: "select", options: INCOTERMS, required: true, span: 2 },
                { name: "message", label: f.message, type: "textarea" },
              ]}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
