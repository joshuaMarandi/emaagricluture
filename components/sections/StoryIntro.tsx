"use client";

import { ArrowDown, Leaf } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Logo } from "@/components/layout/Logo";
import { cn } from "@/lib/format";

/**
 * Branded welcome screen shown while the 3D farm loads, so the first thing a
 * visitor sees is intentional (logo, a growing sprout, what's happening and
 * the organic promise) rather than a half-loaded scene. It is server-rendered
 * (visible before any JS runs) and hidden by HeroStory once the 3D is ready.
 */
export function StoryIntro({ visible, progress, onSkip }: { visible: boolean; progress: number; onSkip: () => void }) {
  const { t } = useI18n();
  const steps = t.hero.introSteps;
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % steps.length), 1900);
    return () => window.clearInterval(id);
  }, [visible, steps.length]);

  const pct = Math.round(Math.min(1, progress) * 100);

  return (
    <div
      className={cn(
        "ema-intro absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden bg-cream px-6 text-center transition-[opacity,visibility,transform] duration-700",
        visible ? "visible opacity-100" : "invisible scale-[1.02] opacity-0",
      )}
      aria-hidden={!visible}
      role="status"
      aria-live="polite"
    >
      {/* the noscript rule keeps the page usable without JavaScript */}
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ema-intro{display:none!important}</style>" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[42%] size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-leaf-100/70 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-[24rem] rounded-full bg-gold/15 blur-3xl" />
      </div>

      <div className="relative flex w-full max-w-md flex-col items-center">
        <Logo className="h-auto w-36 sm:w-44" />
        <Sprout />
        <p className="mt-2 font-display text-3xl leading-tight text-forest-deep sm:text-4xl">{t.hero.introTitle}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{t.hero.introBody}</p>

        <div className="mt-7 w-full max-w-xs">
          <div className="relative h-1.5 overflow-hidden rounded-full bg-leaf-100">
            <span
              className="absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-leaf to-gold transition-[width] duration-700 ease-out"
              style={{ width: `${Math.max(6, pct)}%` }}
            />
            <span aria-hidden className="ema-intro-shimmer absolute inset-y-0 w-1/3 rounded-full bg-white/50" />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-xs font-medium text-forest-deep/80">
            <span key={step} className="ema-intro-step truncate">
              {steps[step]}
            </span>
            <span className="tabular-nums">{pct}%</span>
          </div>
        </div>

        <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-leaf-200 bg-white/80 px-4 py-1.5 text-xs font-semibold text-leaf-700 shadow-soft">
          <Leaf className="size-3.5" aria-hidden /> {t.organic.tagline}
        </p>

        <button type="button" onClick={onSkip} tabIndex={visible ? 0 : -1} className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-forest-deep/70 underline-offset-4 hover:text-forest-deep hover:underline">
          {t.hero.introSkip} <ArrowDown className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** A small sun rising behind a sprout that grows its leaves (pure CSS/SVG). */
function Sprout() {
  return (
    <svg viewBox="0 0 120 90" className="mt-6 h-20 w-28" aria-hidden>
      <circle className="ema-intro-sun" cx="60" cy="58" r="22" fill="#f2c14e" opacity="0.35" />
      <path d="M12 78 Q60 70 108 78" stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.55" />
      <path className="ema-intro-stem" d="M60 76 C60 64 60 54 61 42" stroke="#2f7d1c" strokeWidth="3.5" strokeLinecap="round" fill="none" pathLength={1} />
      <path className="ema-intro-leaf ema-intro-leaf-l" d="M60 56 C48 56 40 48 38 38 C50 37 58 44 60 56 Z" fill="#5db52a" />
      <path className="ema-intro-leaf ema-intro-leaf-r" d="M61 46 C72 46 82 38 84 27 C71 26 63 34 61 46 Z" fill="#3f9a22" />
    </svg>
  );
}
