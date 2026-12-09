"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

/** Counts up the numeric part of values like "1,200", "500+", "12". */
function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const match = value.match(/^([^\d]*)([\d,.]+)(.*)$/);
  const target = match ? Number(match[2].replace(/,/g, "")) : NaN;
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView || Number.isNaN(target) || reduce) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1600);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, reduce]);

  if (!match || Number.isNaN(target)) return <span ref={ref}>{value}</span>;
  const shown = reduce || !inView ? (reduce ? target : 0) : n;
  return (
    <span ref={ref} aria-label={value}>
      <span aria-hidden>
        {match[1]}
        {shown.toLocaleString("en-US")}
        {match[3]}
      </span>
    </span>
  );
}

export function Stats({ stats, label }: { stats: Array<{ value: string; label: string }>; label: string }) {
  return (
    <section aria-label={label} className="relative">
      <div className="container-ema">
        <div className="glass shine grid grid-cols-2 gap-y-8 rounded-[2rem] px-6 py-10 sm:px-10 lg:grid-cols-4 lg:divide-x lg:divide-line">
          {stats.map((s) => (
            <div key={s.label} className="text-center lg:px-6">
              <p className="font-display text-4xl text-forest-deep sm:text-5xl lg:text-6xl">
                <CountUp value={s.value} />
              </p>
              <p className="mt-2 text-sm font-medium text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
