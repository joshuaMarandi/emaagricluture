"use client";

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mulberry32 } from "./utils";

export type TreeKind = "avocado" | "acacia";

export type TreeTemplate = {
  wood: THREE.BufferGeometry; // trunk + branches (bark material)
  leaves: THREE.BufferGeometry; // foliage cards (atlas material)
  fruit: THREE.BufferGeometry | null; // avocados
  shadow: THREE.BufferGeometry; // soft blob decal
};

/** Tapered branch (cylinder) from a → b, with bark UVs scaled by length. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, seg = 7) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 3, true);
  // bend slightly for organic look
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / len + 0.5;
    p.setX(i, p.getX(i) + Math.sin(y * Math.PI) * len * 0.04);
  }
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * len * 0.8);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(a.x, a.y, a.z);
  g.computeVertexNormals();
  return g;
}

/**
 * Foliage card: a quad showing one atlas cell (leafy branch), with normals
 * pointing away from the canopy centre so the canopy shades like a soft volume.
 */
function card(pos: THREE.Vector3, center: THREE.Vector3, size: number, cell: number, rnd: () => number, upBias = 0.4) {
  const out = new THREE.Vector3().subVectors(pos, center).normalize();
  const tangentSeed = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
  const right = new THREE.Vector3().crossVectors(out, tangentSeed).normalize();
  // the branch points outward / upward
  const up = new THREE.Vector3().copy(out).multiplyScalar(1 - upBias).add(new THREE.Vector3(0, upBias, 0)).normalize();
  right.crossVectors(up, out).normalize();
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  const h = size;
  const w = size;
  const base = pos.clone().addScaledVector(up, -h * 0.35);
  const corners = [
    base.clone().addScaledVector(right, -w / 2),
    base.clone().addScaledVector(right, w / 2),
    base.clone().addScaledVector(right, w / 2).addScaledVector(up, h),
    base.clone().addScaledVector(right, -w / 2).addScaledVector(up, h),
  ];
  const u0 = (cell % 2) * 0.5;
  const v0 = cell < 2 ? 0.5 : 0;
  const uvs = [u0, v0, u0 + 0.5, v0, u0 + 0.5, v0 + 0.5, u0, v0 + 0.5];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(corners.flatMap((c) => [c.x, c.y, c.z]), 3));
  const n = corners.map((c) => new THREE.Vector3().subVectors(c, center).normalize().lerp(new THREE.Vector3(0, 1, 0), 0.25).normalize());
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

let avocadoGeo: THREE.BufferGeometry | null = null;
/** Pear-shaped avocado fruit (lathe), ~11 cm. */
export function getAvocadoGeometry() {
  if (avocadoGeo) return avocadoGeo;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = -0.055 + t * 0.115;
    const r = Math.sin(Math.PI * t) * (0.04 - t * 0.016) + (t < 0.05 ? 0.002 : 0);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  avocadoGeo = new THREE.LatheGeometry(pts, 10);
  avocadoGeo.computeVertexNormals();
  return avocadoGeo;
}

const cache = new Map<string, TreeTemplate>();

/** Builds (and caches) a merged tree template. `detail` scales the card count. */
export function getTreeTemplate(kind: TreeKind, detail = 1, seed = 1): TreeTemplate {
  const key = `${kind}-${detail}-${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rnd = mulberry32(seed * 7919 + (kind === "avocado" ? 1 : 2));
  const wood: THREE.BufferGeometry[] = [];
  const leaves: THREE.BufferGeometry[] = [];
  const fruit: THREE.BufferGeometry[] = [];

  if (kind === "avocado") {
    // short trunk, several upward limbs, dense rounded canopy reaching low
    const top = new THREE.Vector3(0.05, 1.1, 0);
    wood.push(limb(new THREE.Vector3(0, 0, 0), top, 0.2, 0.15, 8));
    const center = new THREE.Vector3(0, 2.55, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rnd() * 0.5;
      const end = new THREE.Vector3(Math.cos(a) * 1.3, 2.3 + rnd() * 0.9, Math.sin(a) * 1.3);
      wood.push(limb(top, end, 0.11, 0.05, 6));
    }
    const count = Math.round(150 * detail);
    for (let i = 0; i < count; i++) {
      // points on a slightly flattened ellipsoid shell, denser outside
      const u = rnd() * Math.PI * 2;
      const v = Math.acos(2 * rnd() - 1);
      const r = 0.62 + rnd() * 0.42;
      const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * 2.05 * r, Math.cos(v) * 1.65 * r, Math.sin(v) * Math.sin(u) * 2.05 * r).add(center);
      if (p.y < 0.95) p.y = 0.95 + rnd() * 0.3;
      leaves.push(card(p, center, 1.05 + rnd() * 0.45, Math.floor(rnd() * 3), rnd));
    }
    const avo = getAvocadoGeometry();
    const fruitCount = Math.round(34 * Math.max(0.6, detail));
    for (let i = 0; i < fruitCount; i++) {
      const u = rnd() * Math.PI * 2;
      const v = Math.PI * (0.45 + rnd() * 0.45); // lower half of canopy
      const r = 0.82 + rnd() * 0.2;
      const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * 2.0 * r, Math.cos(v) * 1.6 * r, Math.sin(v) * Math.sin(u) * 2.0 * r).add(center);
      const f = avo.clone();
      const s = 0.9 + rnd() * 0.35;
      f.scale(s, s, s);
      f.rotateZ((rnd() - 0.5) * 0.4);
      f.translate(p.x, p.y, p.z);
      fruit.push(f);
    }
  } else {
    // acacia: tall trunk splitting into spreading limbs, flat umbrella crown
    const fork = new THREE.Vector3((rnd() - 0.5) * 0.3, 2.0 + rnd() * 0.5, (rnd() - 0.5) * 0.3);
    wood.push(limb(new THREE.Vector3(0, 0, 0), fork, 0.22, 0.16, 8));
    const crownY = fork.y + 1.5 + rnd() * 0.5;
    const center = new THREE.Vector3(0, crownY, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rnd() * 0.8;
      const end = new THREE.Vector3(Math.cos(a) * (2 + rnd()), crownY - 0.1 + rnd() * 0.3, Math.sin(a) * (2 + rnd()));
      wood.push(limb(fork, end, 0.12, 0.05, 6));
    }
    const count = Math.round(130 * detail);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = Math.sqrt(rnd()) * 3.4;
      const p = new THREE.Vector3(Math.cos(a) * rr, crownY + (rnd() - 0.35) * 0.7 * (1 - rr / 4.5), Math.sin(a) * rr * 0.9);
      leaves.push(card(p, center.clone().setY(crownY - 1.6), 1.15 + rnd() * 0.5, Math.floor(rnd() * 3), rnd, 0.7));
    }
  }

  const shadow = new THREE.CircleGeometry(kind === "avocado" ? 2.3 : 3.2, 24).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
  const tpl: TreeTemplate = {
    wood: mergeGeometries(wood.map((g) => (g.index ? g.toNonIndexed() : g)))!,
    leaves: mergeGeometries(leaves.map((g) => g.toNonIndexed()))!,
    fruit: fruit.length ? mergeGeometries(fruit.map((g) => (g.index ? g.toNonIndexed() : g)))! : null,
    shadow,
  };
  tpl.wood.computeBoundingSphere();
  tpl.leaves.computeBoundingSphere();
  cache.set(key, tpl);
  return tpl;
}

let blobTex: THREE.Texture | null = null;
/** Soft radial shadow texture for tree/vehicle contact shadows. */
export function getBlobShadowTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(0.55, "rgba(0,0,0,0.3)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}
