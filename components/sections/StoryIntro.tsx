"use client";

import { Leaf } from "lucide-react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Logo } from "@/components/layout/Logo";
import { cn } from "@/lib/format";

/**
 * Simple cover shown while the 3D farm loads: one organic message and a
 * "please wait" line. HeroStory locks scrolling while it is visible and fades
 * it out once the scene has rendered.
 */
export function StoryIntro({ visible, progress }: { visible: boolean; progress: number }) {
  const { t } = useI18n();
  const pct = Math.round(Math.min(1, progress) * 100);
  return (
    <div
      className={cn(
        "ema-intro absolute inset-0 z-30 flex flex-col items-center justify-center bg-cream px-6 text-center transition-[opacity,visibility] duration-[900ms] ease-out",
        visible ? "visible opacity-100" : "invisible opacity-0",
      )}
      aria-hidden={!visible}
      role="status"
      aria-live="polite"
    >
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ema-intro{display:none!important}</style>" }} />
      <Logo className="h-auto w-32 sm:w-40" />
      <p className="mt-8 inline-flex items-center gap-2 font-display text-2xl leading-snug text-forest-deep sm:text-3xl">
        <Leaf className="size-6 shrink-0 text-leaf-600" aria-hidden />
        {t.hero.introTitle}
      </p>
      <p className="mt-3 text-sm text-muted sm:text-base">{t.hero.introBody}</p>
      <div className="mt-6 h-1 w-48 overflow-hidden rounded-full bg-leaf-100">
        <span className="block h-full rounded-full bg-leaf transition-[width] duration-700 ease-out" style={{ width: `${Math.max(5, pct)}%` }} />
      </div>
    </div>
  );
}
