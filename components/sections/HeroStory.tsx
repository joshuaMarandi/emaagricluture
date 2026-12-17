"use client";

import dynamic from "next/dynamic";
import Link from "@/components/i18n/Link";
import { useI18n } from "@/components/i18n/I18nProvider";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, ChevronsDown } from "lucide-react";
import { STAGE_COUNT, storyState, useStoryUI } from "@/components/3d/story-store";
import { detectTier } from "@/components/3d/quality";
import { getLenis } from "@/components/layout/SmoothScroll";
import { cn } from "@/lib/format";
import type { EditableContent } from "@/content/en";
import { StoryIntro } from "./StoryIntro";
import { HeroVideo } from "./HeroVideo";
import type { HeroMode } from "@/lib/hero-mode";

gsap.registerPlugin(ScrollTrigger);

const StoryCanvas = dynamic(() => import("@/components/3d/StoryCanvas"), { ssr: false });

type Props = { hero: EditableContent["hero"]; story: EditableContent["story"]; mode?: HeroMode };

/** Vh per stage transition. Total track = (STAGE_COUNT) * STAGE_VH. */
const STAGE_VH = 100;

export function HeroStory({ hero, story, mode = "3d" }: Props) {
  const video = mode === "video";
  const track = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const progress = useMotionValue(0);
  const stage = useStoryUI((s) => s.stage);
  const tier = useStoryUI((s) => s.tier);
  const ready = useStoryUI((s) => s.ready);
  const loadProgress = useStoryUI((s) => s.loadProgress);
  const tierKnown = useStoryUI((s) => s.tierKnown);
  const [loadCanvas, setLoadCanvas] = useState(false);
  const [inView, setInView] = useState(true);
  const { t, lang } = useI18n();

  // loading cover (StoryIntro): visible until the 3D has rendered, scrolling locked meanwhile
  const [revealed, setRevealed] = useState(() => useStoryUI.getState().ready);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), 25000); // safety net only
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!ready) return;
    // give the scene a moment to finish its first frames under the cover, then fade
    const id = window.setTimeout(() => setRevealed(true), 700);
    return () => window.clearTimeout(id);
  }, [ready]);

  // 1. pick a quality tier on the client
  useEffect(() => {
    if (video) return; // the video needs no 3D bundle
    const t = detectTier();
    useStoryUI.getState().setTier(t);
    if (t === "low") return;
    useStoryUI.getState().setLoadProgress(0.1);
    // 2. defer the 3D bundle until the page has painted (keeps LCP fast)
    const start = () => {
      useStoryUI.getState().setLoadProgress(0.35);
      setLoadCanvas(true);
    };
    if (document.readyState === "complete") {
      const id = window.setTimeout(start, 120);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, [video]);

  // 3. scroll → progress
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        storyState.target = self.progress;
        progress.set(self.progress);
        useStoryUI.getState().setStage(Math.round(self.progress * (STAGE_COUNT - 1)));
      },
    });
    return () => st.kill();
  }, [progress]);

  // 4. pause rendering when the story is off-screen or the tab is hidden
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    const onVis = () => setInView(document.visibilityState === "visible" && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const scrollToStage = (i: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + (i / (STAGE_COUNT - 1)) * (el.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  const skip = () => {
    const after = document.getElementById("after-story");
    if (!after) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(after, { offset: -80, duration: 1.2 });
    else after.scrollIntoView({ behavior: "smooth" });
    after.focus({ preventScroll: true });
  };

  const fallback = tierKnown && tier === "low";
  const introVisible = !video && !revealed && !timedOut && !fallback;

  useEffect(() => {
    if (!introVisible) return;
    window.scrollTo(0, 0);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const block = (e: Event) => e.preventDefault();
    const keys = (e: KeyboardEvent) => {
      if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) e.preventDefault();
    };
    window.addEventListener("wheel", block, { passive: false, capture: true });
    window.addEventListener("touchmove", block, { passive: false, capture: true });
    window.addEventListener("keydown", keys, { capture: true });
    const raf = requestAnimationFrame(() => getLenis()?.stop());
    return () => {
      cancelAnimationFrame(raf);
      html.style.overflow = prev;
      window.removeEventListener("wheel", block, { capture: true });
      window.removeEventListener("touchmove", block, { capture: true });
      window.removeEventListener("keydown", keys, { capture: true });
      getLenis()?.start();
    };
  }, [introVisible]);

  return (
    <section
      ref={section}
      aria-label={t.hero.storyLabel}
      className="relative"
      style={{ height: `${(STAGE_COUNT + 1) * STAGE_VH}svh` }}
    >
      {/* scroll track that drives progress (the extra 100svh is the curtain overlap) */}
      <div ref={track} className="pointer-events-none absolute inset-x-0 top-0" style={{ height: `${STAGE_COUNT * STAGE_VH}svh` }} />

      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {video ? (
          <HeroVideo progress={progress} active={inView} />
        ) : (
          /* poster: paints instantly, fades when 3D is ready */
          <div className={cn("absolute inset-0 transition-opacity duration-1000", ready && !fallback ? "opacity-0" : "opacity-100")}>
            {fallback ? <FallbackArt progress={progress} /> : <PosterArt />}
          </div>
        )}

        {!video && loadCanvas && !fallback && (
          <div className={cn("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}>
            <StoryCanvas active={inView} onReady={() => useStoryUI.getState().setReady(true)} />
          </div>
        )}

        <StoryIntro visible={introVisible} progress={loadProgress} />

        {/* legibility scrims (the film is busier than the 3D framing, so it gets an extra left fade) */}
        {video && (
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[62%] bg-gradient-to-r from-cream/90 via-cream/60 to-transparent max-md:hidden" />
        )}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_75%_at_0%_50%,rgba(255,252,243,0.85)_0%,rgba(255,252,243,0.35)_42%,rgba(255,252,243,0)_64%)] max-md:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-cream via-cream/85 to-transparent md:hidden" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cream/70 to-transparent" />

        {/* stage copy — kept on the left (where the 3D framing leaves room) in every language */}
        <div dir="ltr" className="container-ema relative flex h-full items-end pb-24 md:items-center md:pb-0">
          <div dir={lang === "ar" ? "rtl" : "ltr"} className={cn("relative w-full", lang === "ar" ? "max-w-xl md:max-w-md lg:max-w-[30rem]" : "max-w-xl")}>
            <HeroPanel hero={hero} progress={progress} onExplore={() => scrollToStage(1)} />
            {story.slice(1).map((s, idx) => (
              <StagePanel key={s.key} index={idx + 1} progress={progress} item={s} />
            ))}
          </div>
        </div>

        {/* stepper */}
        <nav
          aria-label={t.hero.stagesLabel}
          className="absolute left-1/2 top-[5.5rem] z-10 -translate-x-1/2 md:left-auto md:right-6 md:top-1/2 md:-translate-y-1/2 md:translate-x-0 lg:right-10"
        >
          <ol className="glass flex items-center gap-1 rounded-full p-1.5 md:flex-col md:gap-2 md:p-2">
            {story.map((s, i) => (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => scrollToStage(i)}
                  aria-current={stage === i ? "step" : undefined}
                  className={cn(
                    "group flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] transition-all md:w-full md:justify-end md:px-3",
                    stage === i ? "bg-forest text-white" : "text-forest-deep/70 hover:bg-white",
                  )}
                >
                  <span className={cn("max-md:hidden", stage === i ? "" : "md:hidden md:group-hover:inline")}>{s.label}</span>
                  <span className={cn("md:hidden", stage === i ? "" : "sr-only")}>{s.label}</span>
                  <span
                    aria-hidden
                    className={cn("size-2 rounded-full transition-all", stage === i ? "scale-125 bg-gold" : "bg-forest/30")}
                  />
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* bottom bar: loader / scroll hint / skip */}
        <div className="absolute inset-x-0 bottom-5 z-10 flex items-center justify-between gap-3 px-4 sm:px-8">
          <button type="button" onClick={skip} className="btn btn-ghost !min-h-10 !px-4 text-xs">
            <ChevronsDown className="size-4" aria-hidden /> {video ? t.hero.skipStory : t.hero.skip}
          </button>
          {!video && !fallback && !ready && loadCanvas && !introVisible && (
            <div className="glass flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium text-forest-deep" role="status" aria-live="polite">
              <span>{t.hero.preparing}</span>
              <span className="relative h-1.5 w-24 overflow-hidden rounded-full bg-leaf-100">
                <span className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-leaf to-gold transition-all duration-500" style={{ width: `${Math.round(loadProgress * 100)}%` }} />
              </span>
              <span className="tabular-nums">{Math.round(loadProgress * 100)}%</span>
            </div>
          )}
          {(video || ready || fallback) && stage === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-forest-deep/70 sm:flex"
            >
              {t.hero.scroll} <ArrowDown className="size-4 animate-bounce" aria-hidden />
            </motion.div>
          )}
          <span className="w-24 max-sm:hidden" />
        </div>
      </div>
    </section>
  );
}

function useStageFade(progress: MotionValue<number>, index: number) {
  const pos = useTransform(progress, (p) => p * (STAGE_COUNT - 1) - index);
  const opacity = useTransform(pos, [-0.55, -0.22, 0.22, 0.55], [0, 1, 1, 0]);
  const y = useTransform(pos, [-0.55, 0, 0.55], [40, 0, -40]);
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? "hidden" : "visible"));
  return { opacity, y, visibility };
}

function HeroPanel({
  hero,
  progress,
  onExplore,
}: {
  hero: Props["hero"];
  progress: MotionValue<number>;
  onExplore: () => void;
}) {
  const pos = useTransform(progress, (p) => p * (STAGE_COUNT - 1));
  const opacity = useTransform(pos, [0, 0.22, 0.5], [1, 1, 0]);
  const y = useTransform(pos, [0, 0.5], [0, -50]);
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? "hidden" : "visible"));
  return (
    <motion.div style={{ opacity, y, visibility }} className="relative">
      <p className="eyebrow">{hero.eyebrow}</p>
      <h1 className="display mt-4 text-[2.7rem] sm:text-6xl lg:text-[5.2rem]">{hero.title}</h1>
      <p className="mt-5 max-w-md text-base leading-relaxed text-ink/75 sm:text-lg">{hero.subtitle}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/shop" className="btn btn-primary">
          {hero.primaryCta} <ArrowRight className="size-4" aria-hidden />
        </Link>
        <button type="button" onClick={onExplore} className="btn btn-ghost">
          {hero.secondaryCta}
        </button>
      </div>
    </motion.div>
  );
}

function StagePanel({
  index,
  progress,
  item,
}: {
  index: number;
  progress: MotionValue<number>;
  item: Props["story"][number];
}) {
  const { opacity, y, visibility } = useStageFade(progress, index);
  return (
    <motion.div style={{ opacity, y, visibility }} className="absolute inset-x-0 bottom-0 md:bottom-auto md:top-1/2 md:-translate-y-1/2">
      <p className="eyebrow flex items-center gap-3">
        <span className="font-display text-base tracking-normal text-gold">0{index + 1}</span>
        <span className="h-px w-8 bg-leaf-400" aria-hidden />
        {item.label}
      </p>
      <h2 className="display mt-3 text-4xl sm:text-5xl lg:text-6xl">{item.title}</h2>
      <p className="mt-4 max-w-md text-base leading-relaxed text-ink/75 sm:text-lg">{item.body}</p>
    </motion.div>
  );
}

/**
 * Real stills rendered from the 3D scenes (public/story). Landscape still for
 * wide screens, portrait still for phones — framed exactly like the live 3D.
 */
function StageStill({ index, priority = false }: { index: number; priority?: boolean }) {
  const alt = useI18n().t.hero.alts[index];
  return (
    <picture>
      <source media="(max-aspect-ratio: 5/6)" srcSet={`/story/stage${index}-m.webp`} />
      <img
        src={`/story/stage${index}-d.webp`}
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover"
        fetchPriority={priority ? "high" : "auto"}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
    </picture>
  );
}

function PosterArt() {
  return (
    <div className="absolute inset-0">
      <StageStill index={0} priority />
    </div>
  );
}

/** 2D story for low-end devices / reduced motion: cross-fading real stills with gentle parallax. */
function FallbackArt({ progress }: { progress: MotionValue<number> }) {
  return (
    <div className="absolute inset-0">
      {Array.from({ length: STAGE_COUNT }, (_, i) => (
        <FallbackLayer key={i} index={i} progress={progress}>
          <StageStill index={i} priority={i === 0} />
        </FallbackLayer>
      ))}
    </div>
  );
}

function FallbackLayer({ index, progress, children }: { index: number; progress: MotionValue<number>; children: React.ReactNode }) {
  const pos = useTransform(progress, (p) => p * (STAGE_COUNT - 1) - index);
  const opacity = useTransform(pos, [-0.6, -0.25, 0.25, 0.6], index === 0 ? [1, 1, 1, 0] : [0, 1, 1, index === STAGE_COUNT - 1 ? 1 : 0]);
  const scale = useTransform(pos, [-1, 0, 1], [1.06, 1, 1.04]);
  const x = useTransform(pos, [-1, 1], ["3%", "-3%"]);
  return (
    <motion.div style={{ opacity, scale, x }} className="absolute inset-0">
      {children}
    </motion.div>
  );
}
