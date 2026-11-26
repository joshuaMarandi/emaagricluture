"use client";

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { getAvocadoGeometry } from "../treeGeometry";

export const CRATE = { w: 0.56, h: 0.31, d: 0.38 };

let shell: THREE.BufferGeometry | null = null;
let fill: THREE.BufferGeometry | null = null;

/** Open-top plastic harvest crate with vent slots (merged geometry, base at y=0). */
export function getCrateShell() {
  if (shell) return shell;
  const { w, h, d } = CRATE;
  const t = 0.02;
  const parts: THREE.BufferGeometry[] = [];
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => parts.push(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z).toNonIndexed());
  box(w, t, d, 0, t / 2, 0); // floor
  // long sides with horizontal slats (vent gaps)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(w, h / 5.2, t, 0, h * (0.12 + i * 0.25), s * (d / 2 - t / 2));
    for (const e of [-1, 1]) box(t * 2.5, h, t * 1.2, e * (w / 2 - t * 1.25), h / 2, s * (d / 2 - t / 2));
  }
  // short sides with hand-hold rim
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) box(t, h / 5.2, d, s * (w / 2 - t / 2), h * (0.12 + i * 0.25), 0);
  }
  box(w, t * 1.4, t * 1.8, 0, h - t * 0.7, d / 2 - t);
  box(w, t * 1.4, t * 1.8, 0, h - t * 0.7, -d / 2 + t);
  shell = mergeGeometries(parts)!;
  shell.computeVertexNormals();
  return shell;
}

/** Top layer of avocados filling a crate. */
export function getCrateFill(seed = 3) {
  if (fill) return fill;
  const avo = getAvocadoGeometry();
  const parts: THREE.BufferGeometry[] = [];
  let a = seed;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let ix = 0; ix < 5; ix++)
    for (let iz = 0; iz < 3; iz++) {
      const g = avo.clone();
      g.rotateZ(Math.PI / 2 + (rnd() - 0.5) * 0.6);
      g.rotateY(rnd() * Math.PI);
      g.translate(-CRATE.w / 2 + 0.07 + ix * 0.105 + (rnd() - 0.5) * 0.02, CRATE.h - 0.045 + rnd() * 0.02, -CRATE.d / 2 + 0.08 + iz * 0.11);
      parts.push(g.index ? g.toNonIndexed() : g);
    }
  fill = mergeGeometries(parts)!;
  return fill;
}
