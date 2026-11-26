"use client";

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function paint(geo: THREE.BufferGeometry, bottom: THREE.Color, top: THREE.Color, minY: number, maxY: number) {
  const pos = geo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) - minY) / (maxY - minY), 0, 1);
    c.copy(bottom).lerp(top, t);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** A curved leaf blade: a plane strip bent along a quadratic arc. */
function leaf(length: number, width: number, droop: number, segments = 5) {
  const g = new THREE.PlaneGeometry(width, length, 1, segments);
  g.translate(0, length / 2, 0);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = y / length;
    // taper to a point and arch outward
    p.setX(i, p.getX(i) * (1 - t * 0.85));
    p.setZ(i, t * t * droop * length);
    p.setY(i, y * (1 - t * droop * 0.35));
  }
  g.computeVertexNormals();
  return g;
}

let crop: THREE.BufferGeometry | null = null;
/** Young maize/bean seedling — 5 arching leaves around a short stem. */
export function getCropGeometry() {
  if (crop) return crop;
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.012, 0.02, 0.22, 5, 1).translate(0, 0.11, 0).toNonIndexed();
  parts.push(stem);
  for (let i = 0; i < 5; i++) {
    const l = leaf(0.34 + (i % 2) * 0.08, 0.075, 0.9).toNonIndexed();
    l.rotateY((i / 5) * Math.PI * 2 + i * 0.4);
    l.translate(0, 0.04 + i * 0.02, 0);
    parts.push(l);
  }
  for (const p of parts) {
    p.deleteAttribute("uv");
    paint(p, new THREE.Color("#3d6b1f"), new THREE.Color("#a8cf4f"), 0, 0.4);
  }
  crop = mergeGeometries(parts)!;
  crop.computeBoundingSphere();
  return crop;
}

let wheat: THREE.BufferGeometry | null = null;
/** Ripe wheat stalk with grain head and a couple of dry leaves. */
export function getWheatGeometry() {
  if (wheat) return wheat;
  const parts: THREE.BufferGeometry[] = [];
  const H = 0.95;
  const stalk = new THREE.CylinderGeometry(0.008, 0.013, H, 4, 3).translate(0, H / 2, 0).toNonIndexed();
  parts.push(stalk);
  const head = new THREE.SphereGeometry(0.034, 6, 6).scale(1, 4.2, 1).translate(0, H + 0.1, 0).toNonIndexed();
  parts.push(head);
  // awns
  for (let i = 0; i < 4; i++) {
    const awn = new THREE.CylinderGeometry(0.002, 0.004, 0.16, 3, 1)
      .translate(0, 0.08, 0)
      .rotateZ(0.25)
      .rotateY((i / 4) * Math.PI * 2)
      .translate(0, H + 0.18, 0)
      .toNonIndexed();
    parts.push(awn);
  }
  for (let i = 0; i < 2; i++) {
    const l = leaf(0.32, 0.04, 0.8, 4).toNonIndexed();
    l.rotateY(i * Math.PI + 0.6);
    l.translate(0, 0.28 + i * 0.18, 0);
    parts.push(l);
  }
  for (const p of parts) {
    p.deleteAttribute("uv");
    paint(p, new THREE.Color("#a98a3d"), new THREE.Color("#f2cf74"), 0, H + 0.25);
  }
  wheat = mergeGeometries(parts)!;
  wheat.computeBoundingSphere();
  return wheat;
}
