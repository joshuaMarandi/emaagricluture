"use client";

import * as THREE from "three";

export const damp = (current: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));

export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Deterministic PRNG so procedural scenes look identical on every load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let dustTexture: THREE.Texture | null = null;
/** Soft round sprite for dust / grain / glow particles (generated, no download). */
export function getSoftSprite(): THREE.Texture {
  if (dustTexture) return dustTexture;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  dustTexture = new THREE.CanvasTexture(canvas);
  dustTexture.colorSpace = THREE.SRGBColorSpace;
  return dustTexture;
}

const noiseCache = new Map<string, THREE.Texture>();
/**
 * Tileable value-noise texture used as roughness/bump detail on soil, concrete
 * and paint — adds realism without downloading texture files.
 */
export function getNoiseTexture(key: string, base: [number, number, number], variance = 18, scale = 4) {
  const hit = noiseCache.get(key);
  if (hit) return hit;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const rnd = mulberry32(key.length * 9973);
  const grid = Array.from({ length: (scale + 1) * (scale + 1) }, () => rnd());
  const at = (x: number, y: number) => grid[(y % scale) * (scale + 1) + (x % scale)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * scale;
      const fy = (y / size) * scale;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const a = at(ix, iy);
      const b = at(ix + 1, iy);
      const c = at(ix, iy + 1);
      const d = at(ix + 1, iy + 1);
      const v = THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, tx), THREE.MathUtils.lerp(c, d, tx), ty);
      const n = (v - 0.5) * variance + (rnd() - 0.5) * variance * 0.6;
      const i = (y * size + x) * 4;
      img.data[i] = base[0] + n;
      img.data[i + 1] = base[1] + n;
      img.data[i + 2] = base[2] + n;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  noiseCache.set(key, tex);
  return tex;
}

/** Convert lat/lon (degrees) to a point on a sphere of radius r. */
export function latLonToVec3(lat: number, lon: number, r: number, target = new THREE.Vector3()) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return target.set(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** World X centre of each stage. Scenes are laid out along X, the camera glides between them. */
export const STAGE_X = [0, 55, 110, 168, 215] as const;
