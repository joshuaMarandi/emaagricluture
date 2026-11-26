"use client";

import * as THREE from "three";

/**
 * Shared procedural shapes and canvas textures for vehicles and buildings.
 */

/** Honeycomb grille (painted once on a canvas). Clone before changing repeat. */
let grilleTex: THREE.CanvasTexture | null = null;
export function getGrilleTexture() {
  if (grilleTex) return grilleTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0b0b";
  g.fillRect(0, 0, 256, 256);
  const R = 9;
  for (let row = 0; row < 20; row++)
    for (let col = 0; col < 18; col++) {
      const x = col * R * 1.75 + (row % 2) * R * 0.875;
      const y = row * R * 1.5;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        g.lineTo(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78);
      }
      g.closePath();
      g.fillStyle = "#020202";
      g.fill();
      g.strokeStyle = "#3a3a3a";
      g.lineWidth = 2;
      g.stroke();
    }
  grilleTex = new THREE.CanvasTexture(c);
  grilleTex.colorSpace = THREE.SRGBColorSpace;
  grilleTex.wrapS = grilleTex.wrapT = THREE.RepeatWrapping;
  return grilleTex;
}

/** Yellow/black diagonal hazard stripes (dock door jambs, bollards). */
let hazardTex: THREE.CanvasTexture | null = null;
export function getHazardTexture() {
  if (hazardTex) return hazardTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f2b705";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#151515";
  for (let i = -128; i < 256; i += 64) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 32, 0);
    g.lineTo(i + 32 + 128, 128);
    g.lineTo(i + 128, 128);
    g.closePath();
    g.fill();
  }
  hazardTex = new THREE.CanvasTexture(c);
  hazardTex.colorSpace = THREE.SRGBColorSpace;
  hazardTex.wrapS = hazardTex.wrapT = THREE.RepeatWrapping;
  return hazardTex;
}

/** Simple text sign texture. */
export function makeSignTexture(text: string, opts: { bg?: string; fg?: string; w?: number; h?: number } = {}) {
  const w = opts.w ?? 256;
  const h = opts.h ?? 128;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = opts.bg ?? "#173f0d";
  g.fillRect(0, 0, w, h);
  g.fillStyle = opts.fg ?? "#ffffff";
  g.font = `700 ${Math.round(h * 0.55)}px "Google Sans", Arial, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + h * 0.03);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Lofted body along +X: a rounded-rectangle cross-section whose half-width,
 * top and bottom vary with x, with a quarter-circle rounding (in plan) at the
 * front over `noseLen`. Used for vehicle cabs.
 */
export function loftBody(opts: {
  x0: number;
  x1: number;
  halfW: (x: number) => number;
  top: (x: number) => number;
  bottom: (x: number) => number;
  /** radius of the top shoulders */
  rTop: number;
  /** radius of the bottom edges */
  rBot?: number;
  /** length of the plan-view front rounding */
  noseLen?: number;
  /** how much the top drops at the very front (fraction of noseLen) */
  noseDrop?: number;
  stations?: number;
}) {
  const { x0, x1, halfW, top, bottom, rTop } = opts;
  const rBot = opts.rBot ?? 0.04;
  const noseLen = opts.noseLen ?? 0.3;
  const noseDrop = opts.noseDrop ?? 0.2;
  const STATIONS = opts.stations ?? 32;
  const inset = (x: number) => {
    const t = THREE.MathUtils.clamp((x - (x1 - noseLen)) / noseLen, 0, 1);
    return noseLen * (1 - Math.sqrt(1 - t * t));
  };
  const ring = (x: number) => {
    const d = inset(x);
    const w = halfW(x) - d;
    const tp = top(x) - d * noseDrop;
    const bt = bottom(x);
    const rt = Math.min(rTop, (tp - bt) * 0.45, w * 0.9);
    const pts: [number, number][] = [];
    const corner = (cy: number, cz: number, r: number, a0: number, a1: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        pts.push([cy + Math.sin(a) * r, cz + Math.cos(a) * r]);
      }
    };
    corner(bt + rBot, w - rBot, rBot, -Math.PI / 2, 0, 3);
    corner(tp - rt, w - rt, rt, 0, Math.PI / 2, 10);
    corner(tp - rt, -(w - rt), rt, Math.PI / 2, Math.PI, 10);
    corner(bt + rBot, -(w - rBot), rBot, Math.PI, Math.PI * 1.5, 3);
    return pts.map(([y, z]) => [x, y, z] as const);
  };
  const rings: (readonly [number, number, number])[][] = [];
  for (let s = 0; s <= STATIONS; s++) {
    const t = s / STATIONS;
    const split = 0.65;
    const x = t < split ? x0 + (t / split) * (x1 - noseLen - x0) : x1 - noseLen + ((t - split) / (1 - split)) * noseLen;
    rings.push(ring(x));
  }
  const n = rings[0].length;
  const pos: number[] = [];
  const idx: number[] = [];
  rings.forEach((r) => r.forEach((p) => pos.push(p[0], p[1], p[2])));
  for (let s = 0; s < STATIONS; s++)
    for (let i = 0; i < n; i++) {
      const i1 = (i + 1) % n;
      const a = s * n + i;
      const b = (s + 1) * n + i;
      const a1 = s * n + i1;
      const b1 = (s + 1) * n + i1;
      idx.push(a, b, a1, b, b1, a1);
    }
  for (const [s, flip] of [
    [STATIONS, true],
    [0, false],
  ] as const) {
    const r = rings[s];
    const cy = r.reduce((acc, p) => acc + p[1], 0) / n;
    const c = pos.length / 3;
    pos.push(r[0][0], cy, 0);
    for (let i = 0; i < n; i++) {
      const a = s * n + i;
      const b = s * n + ((i + 1) % n);
      if (flip) idx.push(c, b, a);
      else idx.push(c, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geometry: g, frontHalfW: halfW(x1) - noseLen, frontTop: top(x1) - noseLen * noseDrop };
}
