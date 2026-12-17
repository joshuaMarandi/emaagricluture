import { HeroStory } from "@/components/sections/HeroStory";
import { FeaturedProducts, FinalCta, HowItWorks, PartnersStrip, Organic, Pillars, Testimonials } from "@/components/sections/HomeSections";
import { Stats } from "@/components/sections/Stats";
import { getSiteContent } from "@/lib/content";
import { getHeroMode } from "@/lib/hero-mode";
import { db, safeRead } from "@/lib/data";
import { getDictionary, langOf } from "@/lib/i18n";

export const revalidate = 300;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = await langOf(params);
  const t = getDictionary(lang);
  const [content, products, partners, heroMode] = await Promise.all([
    getSiteContent(lang),
    safeRead("featured products", () => db().listProducts({ sort: "featured" }), []),
    safeRead("partners", () => db().listPartners(), []),
    getHeroMode(),
  ]);
  const featured = products.filter((p) => p.featured);

  return (
    <>
      <HeroStory hero={content.hero} story={content.story} mode={heroMode} />
      {/* curtain: slides up over the last frame of the story (3D or video) */}
      <div
        id="after-story"
        tabIndex={-1}
        className="relative z-10 -mt-[100svh] rounded-t-[2.5rem] bg-cream pt-16 shadow-[0_-30px_60px_-30px_rgba(23,63,13,0.25)] outline-none sm:pt-24"
      >
        <Stats stats={content.stats} label={t.home.impact} />
        <Organic t={t} />
        <Pillars pillars={content.pillars} t={t} />
        <FeaturedProducts products={featured.length ? featured : products} t={t} />
        <HowItWorks t={t} />
        <PartnersStrip partners={partners} t={t} />
        <Testimonials items={content.testimonials} t={t} />
        <FinalCta cta={content.cta} t={t} />
      </div>
    </>
  );
}
