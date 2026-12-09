import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { TrackOrder } from "@/components/shop/TrackOrder";
import { getDictionary, langOf } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/orders/track">): Promise<Metadata> {
  const t = getDictionary(await langOf(params)).meta.track;
  return { title: t.title, description: t.description };
}

export default async function TrackPage({ params }: PageProps<"/[lang]/orders/track">) {
  const t = getDictionary(await langOf(params)).track;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} intro={t.intro} />
      <section className="pb-[var(--ema-section-y)]">
        <div className="container-ema max-w-3xl">
          <TrackOrder />
        </div>
      </section>
    </>
  );
}
