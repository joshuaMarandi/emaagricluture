import type { Metadata } from "next";
import { FileCheck2, Globe2, PackageOpen, Ship } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { LeadForm } from "@/components/forms/LeadForm";
import { INCOTERMS, UNITS } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Wholesale & Export Inquiry",
  description: "Bulk supply of Tanzanian avocados, cashews, coffee, spices, tea, vanilla and more. Request a quote with your incoterms and destination.",
};

const PRODUCTS = ["Avocados (Hass)", "Cashew nuts", "Coffee (Arabica)", "Spices", "Tea", "Vanilla", "Dried fruits", "Fresh fruits", "Other / multiple"];

export default async function WholesalePage({ searchParams }: { searchParams: Promise<{ direction?: string }> }) {
  const { direction } = await searchParams;
  return (
    <>
      <PageHero
        eyebrow="Wholesale · Export · Import"
        title="Bulk supply, export-ready."
        intro="For importers, distributors, processors and retailers. Tell us what you need and where — we'll come back with availability, specs and a quote."
      />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema grid gap-10 lg:grid-cols-[1fr_1.5fr]">
          <div className="space-y-4">
            {[
              { icon: PackageOpen, title: "Consistent grading", body: "Product specs agreed up front and checked at packing." },
              { icon: FileCheck2, title: "Full documentation", body: "Phytosanitary, certificate of origin, quality and lab reports." },
              { icon: Ship, title: "Flexible incoterms", body: "EXW to DDP — by air or sea, LCL or full containers." },
              { icon: Globe2, title: "Imports too", body: "We source inputs, equipment and packaging into Tanzania." },
            ].map((b, i) => (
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
              submitLabel="Request a quote"
              successTitle="Inquiry received"
              successBody="Our trade team will reply within one business day with availability and pricing."
              initial={{ direction: direction === "import" ? "import" : "export" }}
              fields={[
                {
                  name: "direction",
                  label: "I want to",
                  type: "radio",
                  options: [
                    { value: "export", label: "Buy from Tanzania (export)" },
                    { value: "import", label: "Supply into Tanzania (import)" },
                  ],
                },
                { name: "name", label: "Contact name", required: true, autoComplete: "name" },
                { name: "company", label: "Company", required: true, autoComplete: "organization" },
                { name: "email", label: "Business email", type: "email", required: true, autoComplete: "email" },
                { name: "phone", label: "Phone / WhatsApp", type: "tel", autoComplete: "tel" },
                { name: "product", label: "Product", type: "select", options: PRODUCTS, required: true },
                { name: "country", label: "Destination / origin country", required: true, autoComplete: "country-name" },
                { name: "quantity", label: "Quantity", required: true, placeholder: "e.g. 18" },
                { name: "unit", label: "Unit", type: "select", options: UNITS, required: true },
                { name: "incoterms", label: "Incoterms", type: "select", options: INCOTERMS, required: true, span: 2 },
                { name: "message", label: "Specs, timeline, packaging, certifications…", type: "textarea" },
              ]}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
