import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Factory, Handshake, PackageCheck, Plane, Ship, Tractor } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Services — Farming, Processing, Exporting, Importing & Partnerships",
  description: "Integrated agribusiness services from Tanzania: farming, processing, exporting, importing and partnerships.",
};

const SERVICES = [
  {
    id: "farming",
    icon: Tractor,
    title: "Farming",
    lead: "Productive land, worked with modern machinery, agritech and sustainable practice.",
    points: ["Own farms and partner outgrower schemes", "Data-driven planting, irrigation and crop protection", "Organic, non-chemical soil management where possible", "Training and inputs for partner farmers"],
    cta: { href: "/community", label: "Our farmer programmes" },
  },
  {
    id: "processing",
    icon: Factory,
    title: "Processing",
    lead: "A clean, modern facility that turns harvests into export-ready products.",
    points: ["Cleaning, sorting and grading", "Drying, roasting and value addition", "Hygienic packing and private labelling", "Quality control and traceability"],
    cta: { href: "/shop", label: "Shop processed products" },
  },
  {
    id: "exporting",
    icon: Plane,
    title: "Exporting",
    lead: "Reliable supply of Tanzanian produce to buyers worldwide, by air and sea.",
    points: ["Avocados, cashews, coffee, spices, tea, vanilla and more", "FOB, CIF and other incoterms", "Phytosanitary, origin and quality documentation", "Consolidated air freight and container shipments"],
    cta: { href: "/wholesale", label: "Request an export quote" },
  },
  {
    id: "importing",
    icon: Ship,
    title: "Importing",
    lead: "We source the inputs, equipment and products our farmers and customers need.",
    points: ["Agricultural inputs and equipment", "Packaging materials", "Clearing and inland delivery", "Sourcing on request"],
    cta: { href: "/wholesale?direction=import", label: "Discuss an import" },
  },
  {
    id: "partnerships",
    icon: Handshake,
    title: "Partnerships",
    lead: "We grow together — with farmers, buyers, logistics providers, investors and NGOs.",
    points: ["Outgrower and contract farming", "Offtake and supply agreements", "Co-investment in processing capacity", "Community and education programmes"],
    cta: { href: "/partners#become-a-partner", label: "Become a partner" },
  },
];

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="One partner, from field to market."
        intro="Farming, processing, exporting, importing and partnerships — integrated so quality is controlled at every step."
      >
        <nav aria-label="Services" className="mt-8 flex flex-wrap justify-center gap-2">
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
