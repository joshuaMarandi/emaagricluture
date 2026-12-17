"use client";

import { useEffect, useRef, useState } from "react";
import type { MotionValue } from "framer-motion";
import { STAGE_COUNT } from "@/components/3d/story-store";
import { useI18n } from "@/components/i18n/I18nProvider";
import { cn } from "@/lib/format";

/** Wide screens get the 16:9 cut, tall screens (phones) the 9:16 centre crop. */
const PORTRAIT = "(max-aspect-ratio: 5/6)";
const SRC = { wide: "/video/hero-d.mp4", tall: "/video/hero-m.mp4" };
const POSTER = { wide: "/video/hero-poster-d.webp", tall: "/video/hero-poster-m.webp" };

/**
 * Video time (seconds) shown when each story stage is centred on screen.
 * public/video/hero-*.mp4 (41 s): farm 0–10.3 · harvest + trucks 10.3–20 ·
 * pack-house 20–30 · export 30–31.1 · partners 31.1–41. Re-time these if the video changes.
 */
const STAGE_TIMES = [0, 15, 25, 30.6, 40.8] as const;

/** Scroll progress (0..1) → video time, piecewise-linear between the stage keyframes. */
function timeAt(progress: number, duration: number) {
  const pos = Math.min(Math.max(progress, 0), 1) * (STAGE_COUNT - 1);
  const i = Math.min(Math.floor(pos), STAGE_TIMES.length - 2);
  const t = STAGE_TIMES[i] + (STAGE_TIMES[i + 1] - STAGE_TIMES[i]) * (pos - i);
  return Math.min(t, duration - 0.05);
}

/**
 * Scroll-scrubbed story video: scrolling moves the film forwards and backwards.
 * The poster paints instantly; the video is downloaded whole (as a blob) after
 * the page has loaded, so seeking is instant instead of waiting on the network.
 */
export function HeroVideo({ progress, active }: { progress: MotionValue<number>; active: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const alt = useI18n().t.hero.alts[0];

  // 1. fetch the right cut once the page has finished loading (keeps LCP on the poster)
  useEffect(() => {
    const url = window.matchMedia(PORTRAIT).matches ? SRC.tall : SRC.wide;
    const ac = new AbortController();
    let blobUrl: string | null = null;
    const load = () =>
      fetch(url, { signal: ac.signal })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => {
          blobUrl = URL.createObjectURL(b);
          setSrc(blobUrl);
        })
        .catch(() => {
          if (!ac.signal.aborted) setSrc(url); // fall back to streaming the file
        });
    let id = 0;
    const start = () => {
      id = window.setTimeout(load, 100);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(id);
      ac.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, []);

  // 2. follow the scroll position, eased so wheel steps don't jump frames
  useEffect(() => {
    const v = video.current;
    if (!v || !src || !active) return;
    let raf = 0;
    let current = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (v.readyState < 1 || !Number.isFinite(v.duration)) return;
      const target = timeAt(progress.get(), v.duration);
      current = current < 0 ? target : current + (target - current) * 0.2;
      if (Math.abs(current - target) < 0.004) current = target;
      if (!v.seeking && Math.abs(v.currentTime - current) > 0.02) v.currentTime = current;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [src, active, progress]);

  const onLoaded = () => {
    const v = video.current;
    if (!v) return;
    // iOS only paints seeks after the element has played once
    v.play()
      .then(() => v.pause())
      .catch(() => {})
      .finally(() => {
        v.currentTime = timeAt(progress.get(), v.duration);
        setShown(true);
      });
  };

  return (
    <div className="absolute inset-0">
      <picture>
        <source media={PORTRAIT} srcSet={POSTER.tall} />
        <img src={POSTER.wide} alt={alt} className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" decoding="async" />
      </picture>
      {src && (
        <video
          ref={video}
          src={src}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden
          tabIndex={-1}
          onLoadedData={onLoaded}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")}
        />
      )}
    </div>
  );
}
