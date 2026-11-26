"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Tractor } from "../models/Tractor";
import { Emitter, type EmitterConfig } from "../Particles";
import { makeFieldMaterial } from "../fieldMaterial";
import { mulberry32, STAGE_X } from "../utils";
import { stageWeight, storyState } from "../story-store";
import { getMaterials } from "../models/materials";
import { useFoliageTexture, useSurface } from "../assets";
import { GrassTufts, type Tuft } from "../Grass";

const HALF = 20; // field half-length along X
const ROWS = 30;
const ROW_GAP = 0.75;
const FURROW_TILE = 5.4; // metres covered by one tile of the furrow photo

/** Two crossed quads showing the seedling cell of the foliage atlas. */
function seedlingGeometry() {
  const parts: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const idx: number[] = [];
  const h = 0.62;
  const w = 0.62;
  for (let k = 0; k < 2; k++) {
    const a = (k * Math.PI) / 2 + 0.4;
    const dx = Math.cos(a) * (w / 2);
    const dz = Math.sin(a) * (w / 2);
    const base = parts.length / 3;
    parts.push(-dx, 0, -dz, dx, 0, dz, dx, h, dz, -dx, h, -dz);
    uvs.push(0.5, 0, 1, 0, 1, 0.5, 0.5, 0.5);
    for (let i = 0; i < 4; i++) normals.push(0, 0.85, 0.5);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(parts, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  g.setIndex(idx);
  return g;
}

/**
 * Scene 1 — FARMING. The EMA tractor cultivates rows of young plants in real
 * ploughed soil. Treadmill: the field scrolls under the tractor, so it drives
 * forever while staying framed by the camera.
 */
export default function FarmScene({ density = 1 }: { density?: number }) {
  const distance = useRef(0);
  const lastTarget = useRef(0);
  const fieldW = HALF * 2 + 8;
  const fieldD = ROWS * ROW_GAP + 6;
  const soil = useSurface("furrows", [fieldW / FURROW_TILE, fieldD / FURROW_TILE]);
  const foliage = useFoliageTexture();

  const soilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: soil.map,
        normalMap: soil.normalMap,
        normalScale: new THREE.Vector2(1.6, 1.6),
        roughness: 1,
        color: "#f2c9a6",
      }),
    [soil],
  );

  const crop = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ map: foliage, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, color: "#dff0c0" });
    const uniforms = makeFieldMaterial(mat, { half: HALF, sway: 0.25 });
    return { mat, uniforms, geo: seedlingGeometry() };
  }, [foliage]);

  const perRow = Math.round(70 * density);
  const cropCount = ROWS * perRow;
  const cropRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const rnd = mulberry32(11);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let k = 0;
    for (let r = 0; r < ROWS; r++) {
      const z = (r - (ROWS - 1) / 2) * ROW_GAP;
      for (let i = 0; i < perRow; i++) {
        // leave the lane the tractor is cultivating freshly tilled
        const x = -HALF + (i / perRow) * HALF * 2 + (rnd() - 0.5) * 0.15;
        const s = 0.55 + rnd() * 0.45;
        o.position.set(x, 0.02, z + (rnd() - 0.5) * 0.08);
        o.rotation.set(0, rnd() * Math.PI * 2, 0);
        o.scale.set(s, s * (0.85 + rnd() * 0.3), s);
        o.updateMatrix();
        cropRef.current!.setMatrixAt(k, o.matrix);
        cropRef.current!.setColorAt(k, c.setHSL(0.24 + (rnd() - 0.5) * 0.04, 0.4, 0.78 + (rnd() - 0.5) * 0.15));
        k++;
      }
    }
    cropRef.current!.instanceMatrix.needsUpdate = true;
    if (cropRef.current!.instanceColor) cropRef.current!.instanceColor.needsUpdate = true;
  }, [perRow]);

  useFrame((state, dt) => {
    if (stageWeight(0) <= 0) return;
    const scrollVel = Math.abs(storyState.target - lastTarget.current) / Math.max(dt, 1e-3);
    lastTarget.current = storyState.target;
    const speed = 1.15 + Math.min(scrollVel * 12, 3);
    distance.current += dt * speed;
    crop.uniforms.uOffset.value = distance.current;
    crop.uniforms.uTime.value = state.clock.elapsedTime;
    const off = (distance.current / FURROW_TILE) % 1;
    soil.map.offset.x = off;
    if (soil.normalMap) soil.normalMap.offset.x = off;
  });

  const getDistance = () => distance.current;

  // grassy headland along the back of the field + a few weeds between the rows
  const grass = useMemo<Tuft[]>(() => {
    const rnd = mulberry32(17);
    const list: Tuft[] = [];
    const back = -fieldD / 2;
    for (let i = 0; i < 900 * density; i++)
      list.push({ x: (rnd() * 2 - 1) * HALF, z: back - 0.2 - Math.pow(rnd(), 0.7) * 6, s: 0.7 + rnd() * 0.7, dry: rnd() < 0.5 });
    for (let i = 0; i < 140 * density; i++)
      list.push({ x: (rnd() * 2 - 1) * HALF, z: (rnd() - 0.5) * (fieldD - 2), s: 0.3 + rnd() * 0.3, dry: rnd() < 0.3 });
    return list;
  }, [density, fieldD]);

  const dust: EmitterConfig = useMemo(
    () => ({
      count: Math.round(130 * density),
      color: "#b98c68",
      size: 1.3,
      life: [1.4, 3.0],
      spread: [0.25, 0.1, 1.3],
      velocity: [-1.5, 0.6, 0],
      velocityJitter: [0.4, 0.3, 0.4],
      gravity: -0.05,
      opacity: 0.28,
      grow: 2.6,
    }),
    [density],
  );
  const wheelDust: EmitterConfig = useMemo(
    () => ({ ...dust, count: Math.round(60 * density), size: 0.8, spread: [0.2, 0.05, 0.2], opacity: 0.22 }),
    [dust, density],
  );

  return (
    <group position={[STAGE_X[0], 0, 0]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} receiveShadow material={soilMat}>
        <planeGeometry args={[fieldW, fieldD]} />
      </mesh>
      <instancedMesh ref={cropRef} args={[crop.geo, crop.mat, cropCount]} frustumCulled={false} />
      <GrassTufts items={grass} treadmill={HALF} getOffset={getDistance} />

      <Tractor getDistance={getDistance} position={[0, 0.02, 0.35]} />
      <Emitter config={dust} position={[-2.9, 0.25, 0.35]} />
      <Emitter config={wheelDust} position={[-1.5, 0.1, 1.45]} />
      <Emitter config={wheelDust} position={[-1.5, 0.1, -0.75]} />

      <Homestead />
    </group>
  );
}

/** Farmstead in the background: plastered barn with corrugated green roof, steel silos. */
function Homestead() {
  const m = getMaterials();
  const roof = useSurface("factorywall", [3, 1.5]);
  const silo = useSurface("corrugated", [6, 2]);
  const roofMat = useMemo(() => new THREE.MeshStandardMaterial({ map: roof.map, normalMap: roof.normalMap, roughness: 0.55, metalness: 0.4, side: THREE.DoubleSide }), [roof]);
  // galvanised steel: bright, slightly metallic; the ribbing comes from the normal map only
  const siloMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        normalMap: silo.normalMap,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughness: 0.38,
        metalness: 0.55,
        color: "#d7dce0",
      }),
    [silo],
  );
  return (
    <group position={[-17, 0, -30]} rotation-y={0.35}>
      <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[8, 3.8, 5]} />
        <meshStandardMaterial color="#f3efe6" roughness={0.9} />
      </mesh>
      {/* pitched roof: two corrugated planes */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 4.55, s * 1.32]} rotation-x={s * 0.62} material={roofMat} castShadow>
          <planeGeometry args={[8.6, 3.2]} />
        </mesh>
      ))}
      <mesh position={[0, 1.45, 2.52]} material={m.leafDarkPaint}>
        <boxGeometry args={[2.4, 2.9, 0.06]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[6.4 + i * 2.6, 0, -0.8]}>
          {/* concrete plinth */}
          <mesh position-y={0.15} castShadow receiveShadow>
            <cylinderGeometry args={[1.3, 1.35, 0.3, 32]} />
            <meshStandardMaterial color="#b8b2a6" roughness={0.95} />
          </mesh>
          <mesh position-y={3.55} material={siloMat} castShadow receiveShadow>
            <cylinderGeometry args={[1.15, 1.15, 6.5, 48, 1, true]} />
          </mesh>
          {/* stiffener rings */}
          {[1.2, 2.6, 4.0, 5.4].map((y) => (
            <mesh key={y} position-y={y} rotation-x={Math.PI / 2} material={m.darkSteel}>
              <torusGeometry args={[1.165, 0.025, 6, 48]} />
            </mesh>
          ))}
          {/* roof cone + vent cap */}
          <mesh position-y={7.25} material={siloMat} castShadow>
            <coneGeometry args={[1.24, 0.9, 48]} />
          </mesh>
          <mesh position-y={7.78} material={m.darkSteel}>
            <cylinderGeometry args={[0.16, 0.2, 0.25, 16]} />
          </mesh>
          {/* caged ladder on the front */}
          <group position={[0, 0, 1.2]}>
            {[-0.2, 0.2].map((x) => (
              <mesh key={x} position={[x, 3.6, 0]} material={m.darkSteel}>
                <boxGeometry args={[0.035, 7.0, 0.035]} />
              </mesh>
            ))}
            {Array.from({ length: 22 }, (_, k) => (
              <mesh key={k} position={[0, 0.4 + k * 0.31, 0]} material={m.darkSteel}>
                <boxGeometry args={[0.4, 0.02, 0.02]} />
              </mesh>
            ))}
            {Array.from({ length: 6 }, (_, k) => (
              <mesh key={`c${k}`} position={[0, 2.6 + k * 0.85, 0.2]} rotation-x={Math.PI / 2} material={m.darkSteel}>
                <torusGeometry args={[0.28, 0.015, 4, 20, Math.PI]} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      {/* auger / feed pipe sloping up to the first silo */}
      <mesh position={[4.3, 4.0, 0.6]} rotation-z={-0.95} material={siloMat} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 8.4, 16]} />
      </mesh>
    </group>
  );
}
