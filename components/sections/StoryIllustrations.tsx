/**
 * Lightweight SVG illustrations of each story stage (≈ a few KB total).
 * Used as the instant-paint poster before WebGL loads and as the complete
 * 2D story on low-end devices / reduced-motion / data-saver.
 */
import { brand } from "@/lib/brand";

const common = {
  viewBox: "0 0 1600 900",
  preserveAspectRatio: "xMaxYMid slice",
  className: "absolute inset-0 h-full w-full",
  "aria-hidden": true,
} as const;

function Sky({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <radialGradient id={`sun-${id}`}>
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.4" stopColor="#fff1cf" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff1cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#sky-${id})`} />
      <circle cx="1180" cy="250" r="260" fill={`url(#sun-${id})`} />
    </>
  );
}

function LogoTractor({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="10" cy="128" rx="190" ry="14" fill="#000" opacity="0.12" />
      {/* body */}
      <path d="M-90 20 h70 l18 62 h120 q30 0 30 30 v18 h-240z" fill={brand.leaf} />
      <rect x="-96" y="-40" width="84" height="66" rx="8" fill="none" stroke={brand.leaf} strokeWidth="12" />
      <rect x="-104" y="-52" width="100" height="12" rx="4" fill={brand.leaf} />
      <rect x="70" y="40" width="8" height="44" fill={brand.charcoal} />
      <rect x="88" y="52" width="7" height="32" fill={brand.charcoal} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={40 + i * 16} y="96" width="6" height="16" rx="3" fill="#fff" opacity="0.8" />
      ))}
      {/* wheels: charcoal tyre, white ring, green hub — as in the logo */}
      {[
        [-60, 116, 62],
        [120, 132, 40],
      ].map(([cx, cy, r], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r} fill={brand.charcoal} />
          <circle cx={cx} cy={cy} r={r * 0.6} fill="#fff" />
          <circle cx={cx} cy={cy} r={r * 0.36} fill={brand.leaf} />
        </g>
      ))}
    </g>
  );
}

export function FarmArt() {
  return (
    <svg {...common}>
      <Sky id="farm" top="#bcd7e8" bottom="#f6ead0" />
      <path d="M0 520 Q300 430 620 500 T1240 470 T1600 500 V900 H0z" fill="#b3c79a" />
      <path d="M0 560 Q420 500 820 560 T1600 540 V900 H0z" fill="#93b066" />
      <path d="M0 610 L1600 590 V900 H0z" fill="#7b5534" />
      {Array.from({ length: 22 }, (_, i) => {
        const x = -400 + i * 110;
        return <path key={i} d={`M${1120} 595 L${x} 900`} stroke="#5e3f26" strokeWidth={i % 2 ? 10 : 22} opacity="0.55" />;
      })}
      {Array.from({ length: 70 }, (_, i) => {
        const row = i % 7;
        const t = Math.floor(i / 7) / 10;
        const x = 1120 + (-1500 + row * 330 - 1120) * (0.15 + t * 0.85);
        const y = 600 + 300 * (0.15 + t * 0.85);
        return <circle key={i} cx={x} cy={y} r={4 + t * 12} fill={brand.leafDark} />;
      })}
      <LogoTractor x={1060} y={560} s={1.25} />
    </svg>
  );
}

export function HarvestArt() {
  return (
    <svg {...common}>
      <Sky id="harv" top="#c6d6e2" bottom="#f7dca6" />
      <path d="M0 540 Q400 470 820 530 T1600 510 V900 H0z" fill="#d9b25d" />
      <path d="M0 600 L1600 580 V900 H0z" fill="#e9c66f" />
      {Array.from({ length: 120 }, (_, i) => (
        <path
          key={i}
          d={`M${(i * 37) % 1600} ${640 + ((i * 53) % 260)} q6 -40 -4 -70`}
          stroke="#b88a2e"
          strokeWidth="3"
          fill="none"
          opacity="0.5"
        />
      ))}
      <g transform="translate(980 470)">
        <ellipse cx="160" cy="250" rx="300" ry="20" fill="#000" opacity="0.12" />
        <rect x="40" y="60" width="300" height="150" rx="22" fill={brand.leaf} />
        <rect x="70" y="10" width="170" height="60" rx="10" fill={brand.leaf} />
        <rect x="250" y="0" width="90" height="80" rx="8" fill="#d7e6ec" stroke={brand.charcoal} strokeWidth="6" />
        <rect x="330" y="170" width="160" height="34" rx="8" fill={brand.leafDark} />
        <circle cx="410" cy="150" r="42" fill="none" stroke={brand.gold} strokeWidth="8" />
        <rect x="-80" y="40" width="160" height="16" rx="8" fill={brand.leaf} transform="rotate(-14 0 48)" />
        <circle cx="270" cy="215" r="58" fill={brand.charcoal} />
        <circle cx="270" cy="215" r="34" fill="#fff" />
        <circle cx="270" cy="215" r="20" fill={brand.leaf} />
        <circle cx="90" cy="228" r="38" fill={brand.charcoal} />
        <circle cx="90" cy="228" r="22" fill="#fff" />
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} cx={-70 + (i % 6) * 6} cy={70 + i * 9} r="4" fill={brand.gold} />
        ))}
      </g>
    </svg>
  );
}

export function ProcessArt() {
  return (
    <svg {...common}>
      <Sky id="proc" top="#dde8ee" bottom="#f5f6f1" />
      <rect x="0" y="640" width="1600" height="260" fill="#e7e8e2" />
      <g transform="translate(640 260)">
        <rect x="0" y="0" width="900" height="400" rx="16" fill="#fff" />
        <rect x="0" y="0" width="900" height="34" rx="12" fill={brand.leaf} />
        <rect x="40" y="70" width="820" height="90" rx="8" fill="#dcecf1" />
        <rect x="40" y="340" width="820" height="16" rx="8" fill={brand.charcoal} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g key={i} transform={`translate(${80 + i * 110} 296)`}>
            <rect width="74" height="44" rx="4" fill="#c8a57a" />
            <rect x="20" y="16" width="34" height="10" rx="2" fill={brand.leaf} />
          </g>
        ))}
        <rect x="120" y="190" width="160" height="110" rx="10" fill="#c9ccd0" />
        <rect x="520" y="170" width="150" height="130" rx="10" fill="#f4f4ef" stroke={brand.leaf} strokeWidth="8" />
      </g>
    </svg>
  );
}

export function ExportArt() {
  return (
    <svg {...common}>
      <Sky id="exp" top="#a9c9e2" bottom="#eef4f6" />
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="3.2" fill={brand.leafDark} />
        </pattern>
        <clipPath id="globe">
          <circle cx="1120" cy="450" r="290" />
        </clipPath>
      </defs>
      <circle cx="1120" cy="450" r="290" fill="#f7f9f2" />
      <g clipPath="url(#globe)" opacity="0.85">
        <path d="M1010 230 q90 -30 150 30 q40 60 10 130 q-20 80 30 150 q20 80 -60 120 q-70 10 -90 -80 q-30 -90 -80 -120 q-60 -50 -20 -140 q20 -60 60 -90z" fill="url(#dots)" />
        <path d="M1230 190 q120 10 160 90 q10 50 -60 60 q-80 10 -110 -60z" fill="url(#dots)" />
      </g>
      <circle cx="1080" cy="520" r="12" fill={brand.gold} />
      {[
        "M1080 520 Q1020 280 960 230",
        "M1080 520 Q1250 330 1330 280",
        "M1080 520 Q1380 420 1460 520",
        "M1080 520 Q780 300 620 360",
      ].map((d, i) => (
        <path key={i} d={d} stroke={brand.gold} strokeWidth="5" fill="none" strokeDasharray="10 12" className="animate-[dash_3s_linear_infinite]" />
      ))}
      <g transform="translate(300 180) rotate(-8)">
        <path d="M0 40 q0 -18 40 -18 h300 q40 0 60 18 q-20 18 -60 18 h-300 q-40 0 -40 -18z" fill="#fff" />
        <path d="M150 34 l-60 -110 h40 l110 110z" fill="#fff" />
        <path d="M170 48 l-50 90 h40 l90 -90z" fill="#e8ece9" />
        <path d="M10 26 l-30 -60 h34 l40 56z" fill={brand.leaf} />
      </g>
    </svg>
  );
}

export function PartnerArt() {
  const nodes = [
    [980, 560],
    [1100, 300],
    [1340, 310],
    [1470, 560],
  ];
  return (
    <svg {...common}>
      <Sky id="part" top="#cfe2d4" bottom="#f5f8ee" />
      {nodes.map(([x, y], i) => (
        <path key={`l${i}`} d={`M${x} ${y} Q${(x + 1220) / 2} ${(y + 450) / 2 + 40} 1220 450`} stroke={brand.leaf} strokeWidth="5" fill="none" />
      ))}
      <circle cx="1220" cy="450" r="70" fill="none" stroke={brand.gold} strokeWidth="16" />
      <circle cx="1260" cy="450" r="70" fill="none" stroke={brand.leaf} strokeWidth="16" />
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="58" fill="#fff" stroke={i % 2 ? brand.gold : brand.leaf} strokeWidth="6" />
          <circle cx={x} cy={y} r="20" fill={i % 2 ? brand.gold : brand.leaf} />
        </g>
      ))}
    </svg>
  );
}

export const STAGE_ART = [FarmArt, HarvestArt, ProcessArt, ExportArt, PartnerArt];
