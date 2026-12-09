import type { ProductArtKey } from "@/lib/data/types";
import { brand } from "@/lib/brand";

/**
 * Branded packaging illustration shown until real product photos are uploaded
 * from the admin. Pure SVG — zero bytes of image download.
 */
const PALETTE: Record<ProductArtKey, { bg: string; pack: string; accent: string; kind: "pouch" | "jar" | "box" | "tube" }> = {
  cashew: { bg: "#f6ecd9", pack: "#fbf6ea", accent: "#c9944a", kind: "pouch" },
  coffee: { bg: "#efe4da", pack: "#3a2b22", accent: "#c08a5a", kind: "pouch" },
  avocado: { bg: "#e8f0da", pack: "#f7f3e8", accent: "#4f7d27", kind: "box" },
  spices: { bg: "#f6e3d6", pack: "#fbf3ea", accent: "#b5562d", kind: "jar" },
  tea: { bg: "#e6eedc", pack: "#f3f6ec", accent: "#5f7226", kind: "pouch" },
  vanilla: { bg: "#efe7dc", pack: "#2f2620", accent: "#d9a33a", kind: "pouch" },
  "dried-mango": { bg: "#fbe9c9", pack: "#fffaf0", accent: "#e59a1e", kind: "pouch" },
  honey: { bg: "#fbefcf", pack: "#f7e2a6", accent: "#d08a12", kind: "jar" },
  generic: { bg: brand.mist, pack: "#ffffff", accent: brand.leaf, kind: "pouch" },
};

function Contents({ art, accent }: { art: ProductArtKey; accent: string }) {
  switch (art) {
    case "cashew":
      return (
        <g fill={accent}>
          {[[-22, 0], [0, -8], [22, 2], [-10, 16], [12, 18]].map(([x, y], i) => (
            <path key={i} transform={`translate(${x} ${y}) rotate(${i * 40})`} d="M-9 -4 q2 -10 12 -6 q8 4 4 12 q-4 7 -10 3 q4 -3 2 -6 q-4 -3 -8 -3z" />
          ))}
        </g>
      );
    case "coffee":
      return (
        <g fill={accent}>
          {[[-18, -4], [4, -10], [20, 4], [-6, 14], [16, 20]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${i * 35})`}>
              <ellipse rx="9" ry="12" />
              <path d="M0 -10 q-4 10 0 20" stroke="#2a1d16" strokeWidth="1.6" fill="none" />
            </g>
          ))}
        </g>
      );
    case "avocado":
      return (
        <g>
          <path d="M0 -24 q16 6 18 26 q2 22 -18 22 q-20 0 -18 -22 q2 -20 18 -26z" fill="#4f7d27" />
          <path d="M0 -14 q11 5 12 19 q1 15 -12 15 q-13 0 -12 -15 q1 -14 12 -19z" fill="#c6e99c" />
          <circle cx="0" cy="8" r="7" fill="#8a5a33" />
        </g>
      );
    case "spices":
      return (
        <g>
          <circle cx="-14" cy="6" r="10" fill="#b5562d" />
          <rect x="2" y="-14" width="26" height="6" rx="3" fill="#8a4a2a" transform="rotate(20)" />
          <rect x="0" y="-4" width="26" height="6" rx="3" fill="#a35a33" transform="rotate(20)" />
          <path d="M-6 -16 l4 10 l-10 -2z" fill="#5a3a22" />
        </g>
      );
    case "tea":
      return (
        <g fill={accent}>
          <path d="M-20 10 q10 -30 34 -26 q-4 26 -34 26z" />
          <path d="M-2 18 q14 -22 32 -14 q-10 20 -32 14z" opacity="0.7" />
        </g>
      );
    case "vanilla":
      return (
        <g>
          <path d="M-28 10 q30 -26 56 -20" stroke="#2a1d16" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M-26 18 q30 -24 54 -18" stroke="#3a2a1f" strokeWidth="5" fill="none" strokeLinecap="round" />
          <g transform="translate(16 -16)" fill="#f8f1d8">
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} rx="4" ry="9" transform={`rotate(${r}) translate(0 -7)`} />
            ))}
            <circle r="3.5" fill={accent} />
          </g>
        </g>
      );
    case "dried-mango":
      return (
        <g fill={accent}>
          <path d="M-24 6 q4 -22 26 -20 q-2 22 -26 20z" />
          <path d="M-2 18 q6 -22 28 -18 q-4 22 -28 18z" opacity="0.8" />
        </g>
      );
    case "honey":
      return (
        <g fill={accent}>
          {[[-12, -8], [12, -8], [0, 12], [-24, 12], [24, 12]].map(([x, y], i) => (
            <path key={i} transform={`translate(${x} ${y})`} d="M0 -11 l10 5.5 v11 l-10 5.5 l-10 -5.5 v-11z" opacity={0.85 - i * 0.1} />
          ))}
        </g>
      );
    default:
      return <circle r="18" fill={accent} />;
  }
}

export function ProductArt({ art, name, label, className }: { art: ProductArtKey; name: string; label?: string; className?: string }) {
  const p = PALETTE[art] ?? PALETTE.generic;
  const dark = p.pack === "#3a2b22" || p.pack === "#2f2620";
  const ink = dark ? "#fbfaf4" : brand.forestDeep;
  const short = name.length > 22 ? name.split(/[—-]/)[0].trim() : name;
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={label ?? name}>
      <defs>
        <radialGradient id={`bg-${art}`} cx="50%" cy="38%" r="70%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor={p.bg} />
        </radialGradient>
        <linearGradient id={`shine-${art}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#bg-${art})`} />
      <ellipse cx="200" cy="350" rx="110" ry="14" fill="#000" opacity="0.08" />

      {p.kind === "pouch" && (
        <g>
          <path d="M110 92 h180 l12 250 q0 10 -10 10 h-184 q-10 0 -10 -10z" fill={p.pack} stroke="#00000010" />
          <rect x="110" y="84" width="180" height="20" rx="4" fill={p.pack} stroke="#00000012" />
          <rect x="110" y="104" width="180" height="16" fill={brand.leaf} />
        </g>
      )}
      {p.kind === "jar" && (
        <g>
          <rect x="128" y="88" width="144" height="34" rx="8" fill={brand.leaf} />
          <path d="M120 128 h160 q12 0 12 14 v190 q0 18 -18 18 h-148 q-18 0 -18 -18 v-190 q0 -14 12 -14z" fill={p.pack} stroke="#00000012" />
        </g>
      )}
      {p.kind === "box" && (
        <g>
          <path d="M92 150 l108 -42 l108 42 v168 l-108 34 l-108 -34z" fill={p.pack} stroke="#00000012" />
          <path d="M92 150 l108 34 l108 -34" fill="none" stroke="#00000014" />
          <path d="M200 184 v168" stroke="#00000014" />
          <path d="M92 150 l108 -42 l108 42 l-108 34z" fill={brand.leaf} opacity="0.9" />
        </g>
      )}
      {p.kind === "tube" && (
        <g>
          <rect x="164" y="70" width="72" height="290" rx="36" fill={p.pack} />
          <rect x="164" y="70" width="72" height="44" rx="22" fill={brand.leaf} />
        </g>
      )}

      {/* label */}
      <g transform={p.kind === "tube" ? "translate(200 230) scale(0.62)" : p.kind === "box" ? "translate(146 262) scale(0.82)" : "translate(200 236)"}>
        <rect x="-74" y="-70" width="148" height="148" rx="18" fill={dark ? "#ffffff12" : "#ffffff"} stroke={dark ? "#ffffff25" : "#00000010"} />
        <g transform="translate(0 -26)">
          <Contents art={art} accent={p.accent} />
        </g>
        <text x="0" y="34" textAnchor="middle" fontFamily="Google Sans, sans-serif" fontSize="15" fontWeight="700" fill={ink}>
          {short.length > 20 ? short.slice(0, 19) + "…" : short}
        </text>
        <text x="0" y="56" textAnchor="middle" fontFamily="sans-serif" fontSize="9" letterSpacing="2.5" fill={dark ? "#c6e99c" : brand.leafDark}>
          EMA AGRICULTURE
        </text>
      </g>
      <rect x="110" y="84" width="180" height="270" fill={`url(#shine-${art})`} opacity={p.kind === "box" ? 0 : 1} />
    </svg>
  );
}
