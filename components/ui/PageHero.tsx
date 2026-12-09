import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

/** Soft, glossy page header used by all inner pages. */
export function PageHero({
  eyebrow,
  title,
  intro,
  children,
  aside,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden pb-14 pt-32 sm:pb-20 sm:pt-40">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 size-[34rem] rounded-full bg-leaf-200/50 blur-3xl" />
        <div className="absolute -right-32 top-10 size-[26rem] rounded-full bg-gold-soft/80 blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-line to-transparent" />
      </div>
      <div className="container-ema flex flex-col items-center gap-10 text-center">
        <Reveal className="flex max-w-4xl flex-col items-center">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="display mt-4 text-[2.6rem] sm:text-6xl lg:text-7xl">{title}</h1>
          {intro && <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>}
          {children}
        </Reveal>
        {aside && (
          <Reveal delay={0.15} className="w-full max-w-2xl">
            {aside}
          </Reveal>
        )}
      </div>
    </section>
  );
}
