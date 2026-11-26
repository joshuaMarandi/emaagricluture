import type { Metadata } from "next";
import { BookOpen, Cpu, Sprout, TrendingUp, Users } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LeadForm } from "@/components/forms/LeadForm";
import { AGE_GROUPS, GENDERS, PROGRAMS } from "@/lib/validation";
import { TZ_REGIONS } from "@/lib/delivery";

export const metadata: Metadata = {
  title: "Community Education — programmes for women and youth",
  description: "EMA Agriculture equips women and youth with the skills and tools to master agritech and sustainable farming.",
};

const PROGRAM_INFO = [
  { icon: Cpu, title: "Agritech basics", body: "Soil testing, weather data, drip irrigation and mobile tools that raise yields." },
  { icon: Sprout, title: "Sustainable farming", body: "Composting, organic manure, water conservation and integrated pest management." },
  { icon: TrendingUp, title: "Agribusiness & market access", body: "Record-keeping, pricing, quality standards and selling to processors and buyers." },
  { icon: Users, title: "Women in agriculture", body: "A peer network, mentorship and access to tools and finance for women farmers." },
  { icon: BookOpen, title: "Youth farming bootcamp", body: "Hands-on seasons on our farms for young people starting their agri-careers." },
];

export default function CommunityPage() {
  return (
    <>
      <PageHero
        eyebrow="Community Education"
        title="We believe in growing together."
        intro="Our programmes give women and youth the skills and tools to master agritech and sustainable farming — and build connections that last long after the training ends."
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
              <p className="font-display text-3xl">Free for participants.</p>
              <p className="mt-2 text-white/70">Programmes run in Swahili and English, on our farms and in partner communities.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="sign-up" className="section-y scroll-mt-24 bg-mist/60">
        <div className="container-ema grid gap-10">
          <SectionHeading
            eyebrow="Join a programme"
            title="Sign up or ask a question"
            intro="Tell us a little about yourself and the programme you're interested in. We'll call you to talk through the next intake."
          />
          <Reveal className="card-soft mx-auto w-full max-w-3xl p-6 sm:p-8">
            <LeadForm
              kind="education"
              submitLabel="Sign up"
              successTitle="Karibu!"
              successBody="Thank you for signing up. Our community team will call you soon about the next intake."
              fields={[
                { name: "name", label: "Full name", required: true, autoComplete: "name" },
                { name: "phone", label: "Phone", type: "tel", required: true, autoComplete: "tel", placeholder: "0754 123 456" },
                { name: "email", label: "Email (optional)", type: "email", autoComplete: "email" },
                { name: "region", label: "Region", type: "select", options: TZ_REGIONS, placeholder: "Select your region" },
                { name: "ageGroup", label: "Age group", type: "select", options: AGE_GROUPS },
                { name: "gender", label: "Gender", type: "select", options: GENDERS },
                { name: "program", label: "Programme", type: "select", options: PROGRAMS, required: true, span: 2, placeholder: "Choose a programme" },
                { name: "message", label: "Anything you'd like us to know?", type: "textarea", rows: 4 },
              ]}
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
