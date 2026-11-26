"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeFieldMaterial, type FieldUniforms } from "./fieldMaterial";
import { mulberry32 } from "./utils";

/**
 * Savanna grass tufts. The blade texture is painted once on a canvas (no
 * download): hundreds of tapered, curved blades in dry-straw, olive and fresh
 * green, darker at the root. Each tuft is three crossed alpha cards.
 */
let grassTex: THREE.CanvasTexture | null = null;
function getGrassTexture() {
  if (grassTex) return grassTex;
  const W = 512;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const rnd = mulberry32(9);
  // two tuft variants side by side: [0,0.5] lush, [0.5,1] dry
  for (let v = 0; v < 2; v++) {
    const ox = v * (W / 2);
    const blades = v === 0 ? 150 : 120;
    for (let i = 0; i < blades; i++) {
      const bx = ox + W / 4 + (rnd() - 0.5) * (W / 2) * 0.55;
      const h = H * (0.45 + rnd() * 0.52);
      const lean = (rnd() - 0.5) * 0.9 + (bx - ox - W / 4) / (W / 4) * 0.35;
      const tipX = bx + lean * h * 0.55;
      const w = 2.2 + rnd() * 3.2;
      const dry = v === 1 ? 0.55 + rnd() * 0.45 : rnd() * 0.45;
      const hue = 82 - dry * 40 + (rnd() - 0.5) * 10;
      const sat = 38 - dry * 8 + rnd() * 10;
      const light = 30 + dry * 26 + rnd() * 14;
      const grad = g.createLinearGradient(0, H, 0, H - h);
      grad.addColorStop(0, `hsl(${hue - 8}, ${sat}%, ${light * 0.45}%)`);
      grad.addColorStop(0.35, `hsl(${hue}, ${sat}%, ${light * 0.85}%)`);
      grad.addColorStop(1, `hsl(${hue + 4}, ${sat - 6}%, ${light * 1.15}%)`);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(bx - w, H);
      g.quadraticCurveTo(bx - w * 0.6 + lean * h * 0.18, H - h * 0.55, tipX, H - h);
      g.quadraticCurveTo(bx + w * 0.6 + lean * h * 0.18, H - h * 0.55, bx + w, H);
      g.closePath();
      g.fill();
    }
    // a few seed heads on the dry variant
    if (v === 1)
      for (let i = 0; i < 14; i++) {
        const x = ox + W / 4 + (rnd() - 0.5) * (W / 2) * 0.5;
        const y = H * (0.05 + rnd() * 0.25);
        g.fillStyle = `hsl(40, 45%, ${58 + rnd() * 15}%)`;
        g.beginPath();
        g.ellipse(x, y, 2.5, 9, (rnd() - 0.5) * 0.8, 0, Math.PI * 2);
        g.fill();
      }
  }
  grassTex = new THREE.CanvasTexture(c);
  grassTex.colorSpace = THREE.SRGBColorSpace;
  grassTex.anisotropy = 4;
  return grassTex;
}

const geoCache = new Map<number, THREE.BufferGeometry>();
/** Three crossed cards; `variant` picks the atlas half. Normals lean up so backs aren't black. */
function tuftGeometry(variant: number) {
  const hit = geoCache.get(variant);
  if (hit) return hit;
  const pos: number[] = [];
  const uv: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const w = 0.9;
  const h = 0.55;
  const u0 = variant * 0.5;
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    const dx = (Math.cos(a) * w) / 2;
    const dz = (Math.sin(a) * w) / 2;
    const b = pos.length / 3;
    pos.push(-dx, 0, -dz, dx, 0, dz, dx, h, dz, -dx, h, -dz);
    uv.push(u0, 0, u0 + 0.5, 0, u0 + 0.5, 1, u0, 1);
    for (let i = 0; i < 4; i++) nor.push(0, 1, 0);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  geoCache.set(variant, g);
  return g;
}

export type Tuft = { x: number; y?: number; z: number; s: number; rot?: number; dry?: boolean };

/**
 * Instanced grass tufts. With `treadmill` the tufts scroll and wrap like the
 * crops (pass `getOffset`); otherwise they're static scenery. Lush and dry
 * variants are separate draw calls (two atlas halves).
 */
export function GrassTufts({
  items,
  treadmill,
  getOffset,
  sway = 0.3,
}: {
  items: Tuft[];
  treadmill?: number;
  getOffset?: () => number;
  sway?: number;
}) {
  const tex = getGrassTexture();
  const groups = useMemo(() => [items.filter((t) => !t.dry), items.filter((t) => t.dry)], [items]);
  const mats = useMemo(
    () =>
      [0, 1].map(() => {
        const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.92, color: "#e9e4c9" });
        const u = makeFieldMaterial(m, { half: treadmill ?? 1e5, sway });
        return { m, u };
      }),
    [tex, treadmill, sway],
  );
  const refs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const rnd = mulberry32(3);
    groups.forEach((list, gi) => {
      const mesh = refs[gi].current;
      if (!mesh) return;
      list.forEach((t, i) => {
        o.position.set(t.x, (t.y ?? 0) - 0.02, t.z);
        o.rotation.set(0, t.rot ?? rnd() * Math.PI, 0);
        o.scale.set(t.s, t.s * (0.8 + rnd() * 0.45), t.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, col.setHSL(0.16 + (rnd() - 0.5) * 0.05, 0.25, 0.8 + (rnd() - 0.5) * 0.2));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, mats]);

  useFrame((state) => {
    const off = getOffset ? getOffset() : 0;
    for (const { u } of mats) {
      (u as FieldUniforms).uOffset.value = off;
      u.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <>
      {groups.map((list, gi) =>
        list.length ? (
          <instancedMesh key={gi} ref={refs[gi]} args={[tuftGeometry(gi), mats[gi].m, list.length]} frustumCulled={false} receiveShadow />
        ) : null,
      )}
    </>
  );
}
