"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { antiTile, useSurface } from "../assets";
import { InstancedTrees, type TreeInstance } from "../Trees";
import { GrassTufts, type Tuft } from "../Grass";
import { mulberry32, STAGE_X } from "../utils";

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number) {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < 5; i++) {
    s += noise(x, y) * a;
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return s;
}

/** Ridged noise: sharp crests and V-shaped gullies, like eroded mountainsides. */
function ridged(x: number, y: number) {
  let s = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < 4; i++) {
    const n = 1 - Math.abs(noise(x * f, y * f) * 2 - 1);
    s += n * n * a;
    f *= 2.1;
    a *= 0.5;
  }
  return s;
}

/** Height of the terrain (world units). Flat where the story happens, hills and mountains behind. */
export function terrainHeight(x: number, z: number) {
  const back = THREE.MathUtils.smoothstep(-z, 60, 140); // 0 near, 1 far behind
  const hills = fbm(x * 0.022, z * 0.022) * 14 * back;
  const mFade = THREE.MathUtils.smoothstep(-z, 130, 220);
  const massif = Math.pow(fbm(x * 0.008 + 3.1, z * 0.008 + 1.7), 2.2);
  // erosion detail scales with altitude so valleys stay smooth and peaks get craggy
  const crags = (ridged(x * 0.03 + 9.2, z * 0.03 - 4.1) - 0.35) * 22 * Math.min(1, massif * 3.2);
  const mountains = (massif * 95 + crags) * mFade;
  const roll = (fbm(x * 0.05, z * 0.05) - 0.5) * 0.9 * THREE.MathUtils.smoothstep(-z, 20, 34);
  return hills + mountains + roll;
}

/**
 * The shared world: real-texture savanna terrain rolling into hills and
 * mountains (a nod to the Uluguru range above Morogoro), dotted with acacias.
 */
export function Landscape({ density = 1 }: { density?: number }) {
  const grass = useSurface("grass", [110, 60]);

  const { geometry, material } = useMemo(() => {
    const W = 760;
    const D = 520;
    const g = new THREE.PlaneGeometry(W, D, Math.round(280 * Math.max(0.6, density)), Math.round(170 * Math.max(0.6, density)));
    g.rotateX(-Math.PI / 2);
    g.translate(80, 0, -D / 2 + 60);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setY(i, terrainHeight(p.getX(i), p.getZ(i)) - 0.02);
    g.computeVertexNormals();

    // colour by altitude + slope: dry savanna → green hills → forest patches → bare rock
    const nrm = g.getAttribute("normal");
    const colors = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    const HILL = new THREE.Color("#b9d59a");
    const FOREST = new THREE.Color("#5f7a3c");
    const ROCK = new THREE.Color("#a39a8c");
    const SCREE = new THREE.Color("#c2b59b");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const h = p.getY(i);
      const steep = 1 - nrm.getY(i); // 0 flat … 1 vertical
      c.setRGB(1, 1, 1).lerp(HILL, THREE.MathUtils.clamp(h / 18, 0, 1) * 0.6);
      if (h > 12) {
        // montane forest in blotches, thinning with altitude
        const f = THREE.MathUtils.smoothstep(noise(x * 0.06 + 4, z * 0.06), 0.42, 0.62) * (1 - THREE.MathUtils.smoothstep(h, 55, 85));
        c.lerp(FOREST, f * 0.85);
      }
      // rock on steep faces and crests, scree below
      const rock = THREE.MathUtils.smoothstep(steep, 0.22, 0.42) * THREE.MathUtils.smoothstep(h, 18, 40);
      c.lerp(ROCK, rock * 0.9);
      c.lerp(SCREE, THREE.MathUtils.smoothstep(h, 60, 95) * (1 - rock) * 0.5);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const m = new THREE.MeshStandardMaterial({ map: grass.map, normalMap: grass.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.96, vertexColors: true, color: "#d8cfa2" });
    antiTile(m, 0.55);
    return { geometry: g, material: m };
  }, [grass, density]);

  /** Clear zones (fields, roads, yards) where no wild tree may grow. */
  const keepClear = (x: number, z: number) =>
    (Math.abs(x - STAGE_X[0]) < 27 && z > -20) || // farm field + homestead
    (Math.abs(x - STAGE_X[1]) < 36 && z > -40) || // avocado orchard + road
    (Math.abs(x - STAGE_X[2]) < 34 && z > -16 && z < 16) || // pack-house + truck yard
    (Math.abs(x - STAGE_X[3]) < 22 && z > -14) || // export stage
    (Math.abs(x - STAGE_X[4]) < 22 && z > -14); // partner stage

  const acacias = useMemo<TreeInstance[]>(() => {
    const rnd = mulberry32(42);
    const list: TreeInstance[] = [];
    const target = Math.round(120 * density);
    let guard = 0;
    while (list.length < target && guard++ < target * 40) {
      const x = -55 + rnd() * 300;
      // bias toward the middle distance so the land reads as dotted savanna
      const z = -100 + Math.pow(rnd(), 0.7) * 92;
      if (keepClear(x, z)) continue;
      if (list.some((t) => Math.hypot(t.x - x, t.z - z) < 6.5)) continue;
      list.push({ x, z, rot: rnd() * Math.PI * 2, scale: 0.8 + rnd() * 0.6, tint: rnd() - 0.5 });
    }
    // lift onto terrain
    return list.map((t) => ({ ...t, y: terrainHeight(t.x, t.z) }));
  }, [density]);

  /** Scattered savanna tufts, densest close to the story (where the camera is) and in clumps. */
  const tufts = useMemo<Tuft[]>(() => {
    const rnd = mulberry32(64);
    const list: Tuft[] = [];
    const target = Math.round(6500 * density);
    let guard = 0;
    while (list.length < target && guard++ < target * 6) {
      const x = -45 + rnd() * 290;
      const z = 14 - Math.pow(rnd(), 1.6) * 70;
      if (keepClear(x, z)) continue;
      // clumpy cover: skip where low-frequency noise says "bare ground"
      if (noise(x * 0.18, z * 0.18) < 0.38 + rnd() * 0.2) continue;
      list.push({ x, z, y: terrainHeight(x, z), s: 0.7 + rnd() * 0.8, dry: rnd() < 0.55 });
    }
    return list;
  }, [density]);

  return (
    <group>
      <mesh geometry={geometry} material={material} receiveShadow />
      <InstancedTrees kind="acacia" items={acacias} detail={density >= 1 ? 1 : 0.6} castShadow={density >= 1} />
      <GrassTufts items={tufts} treadmill={1e4} sway={0.25} />
    </group>
  );
}
