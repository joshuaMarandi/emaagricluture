"use client";

import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Tractor } from "../models/Tractor";
import { Wheel } from "../models/Wheel";
import { getMaterials } from "../models/materials";
import { CRATE, getCrateFill, getCrateShell } from "../models/Crate";
import { Emitter, type EmitterConfig } from "../Particles";
import { makeFieldMaterial, type FieldUniforms } from "../fieldMaterial";
import { InstancedTrees, type TreeInstance } from "../Trees";
import { GrassTufts, type Tuft } from "../Grass";
import { mulberry32, STAGE_X } from "../utils";
import { stageWeight } from "../story-store";
import { useSurface } from "../assets";

const HALF = 26; // treadmill span for road texture + crates
const TREE_HALF = 30; // orchard treadmill span (wider so wrap edges stay off-screen)
const LANE = 2.3; // half-width of the soil road
const VERGE = 3.0; // grass verge between road edge and the first trees
const TRACTOR_X = 3.2;

/**
 * Scene 2 — HARVESTING AVOCADOS. Rows of fruiting avocado trees beside a red
 * laterite track; picked fruit waits in green crates; the EMA tractor tows a
 * trailer stacked with full crates to the pack-house. (Same fruit that is
 * processed in scene 3.)
 */
export default function HarvestScene({ density = 1 }: { density?: number }) {
  const distance = useRef(0);
  const treeUniforms = useRef<FieldUniforms[]>([]);
  const track = useSurface("laterite", [(HALF * 2) / 4, (LANE * 2) / 4]);
  const trackMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: track.map, normalMap: track.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 1, color: "#e8c2a4" }),
    [track],
  );

  /**
   * Orchard beside the road: several rows beyond the far verge (set back from the
   * road edge so canopies never overhang it) and one roadside row on the near
   * side. Natural perspective does the rest: near trees big, far trees small.
   */
  const trees = useMemo<TreeInstance[]>(() => {
    const rnd = mulberry32(77);
    const list: TreeInstance[] = [];
    const first = -(LANE + VERGE + 2.4); // canopy radius ≈ 2.4 m
    const farRows = Array.from({ length: density >= 1 ? 5 : 4 }, (_, i) => first - i * 5.6);
    // near roadside row sits close to the camera: big in frame, below the sightline to the tractor
    const rows = [...farRows, LANE + VERGE + 6.2];
    rows.forEach((z, ri) => {
      const spacing = ri === rows.length - 1 ? 8.5 : 5.4; // sparser near row keeps the view open
      for (let x = -TREE_HALF; x < TREE_HALF; x += spacing) {
        list.push({
          x: x + (ri % 2) * 2.7 + (rnd() - 0.5) * 0.8,
          z: z + (rnd() - 0.5) * 0.6,
          rot: rnd() * Math.PI * 2,
          scale: ri === rows.length - 1 ? 0.8 + rnd() * 0.2 : 0.85 + rnd() * 0.35,
          tint: rnd() - 0.5,
        });
      }
    });
    return list;
  }, [density]);

  /**
   * Grass: thick along both verges, a worn hump between the wheel tracks, and
   * patchy cover on the orchard floor (thinner under the canopies).
   */
  const grass = useMemo<Tuft[]>(() => {
    const rnd = mulberry32(31);
    const list: Tuft[] = [];
    const n = density >= 1 ? 1 : 0.5;
    const add = (count: number, zMin: number, zMax: number, sMin: number, sMax: number, dryP: number) => {
      for (let i = 0; i < count * n; i++)
        list.push({ x: (rnd() * 2 - 1) * TREE_HALF, z: zMin + rnd() * (zMax - zMin), s: sMin + rnd() * (sMax - sMin), dry: rnd() < dryP });
    };
    add(900, -(LANE + VERGE + 0.6), -(LANE - 0.1), 0.7, 1.35, 0.45); // far verge
    add(700, LANE - 0.1, LANE + VERGE + 4, 0.8, 1.5, 0.4); // near verge (big in frame)
    add(260, -0.35, 0.35, 0.35, 0.6, 0.6); // centre hump between the tyre tracks
    add(1400, -(LANE + VERGE + 30), -(LANE + VERGE + 0.6), 0.6, 1.2, 0.5); // orchard floor
    return list;
  }, [density]);

  // crates waiting under the first row of trees (they move with the treadmill)
  const crates = useMemo(() => {
    const rnd = mulberry32(5);
    const list: { x: number; z: number; y: number; rot: number }[] = [];
    for (let x = -HALF + 1; x < HALF; x += 3.4 + rnd() * 2.5) {
      const n = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        // on the far verge, off the road, waiting for collection
        list.push({ x: x + i * 0.62, z: -(LANE + 1.0) - rnd() * 0.5, y: 0, rot: (rnd() - 0.5) * 0.3 });
        if (rnd() < 0.3) list.push({ x: x + i * 0.62, z: -(LANE + 1.0), y: CRATE.h, rot: (rnd() - 0.5) * 0.2 });
      }
    }
    return list;
  }, []);

  const crateMats = useMemo(() => {
    const m = getMaterials();
    const shell = m.crate.clone();
    const fruit = m.avocado.clone();
    const u = [makeFieldMaterial(shell, { half: HALF }), makeFieldMaterial(fruit, { half: HALF })];
    return { shell, fruit, u };
  }, []);
  const shellRef = useRef<THREE.InstancedMesh>(null);
  const fillRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (const mesh of [shellRef.current, fillRef.current]) {
      if (!mesh) continue;
      crates.forEach((c, i) => {
        o.position.set(c.x, c.y + 0.01, c.z);
        o.rotation.set(0, c.rot, 0);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [crates]);

  const onTreeUniforms = useCallback((u: FieldUniforms[]) => {
    treeUniforms.current = u;
  }, []);

  useFrame((state, dt) => {
    if (stageWeight(1) <= 0) return;
    distance.current += dt * 1.25;
    const t = state.clock.elapsedTime;
    for (const u of [...treeUniforms.current, ...crateMats.u]) {
      u.uOffset.value = distance.current;
      u.uTime.value = t;
    }
    const off = (distance.current / 4) % 1;
    track.map.offset.x = off;
    if (track.normalMap) track.normalMap.offset.x = off;
  });

  const getDistance = () => distance.current;
  const dust: EmitterConfig = useMemo(
    () => ({
      count: Math.round(90 * density),
      color: "#b97a52",
      size: 1.1,
      life: [1.2, 2.6],
      spread: [0.3, 0.1, 1.0],
      velocity: [-1.3, 0.45, 0],
      velocityJitter: [0.4, 0.25, 0.35],
      gravity: -0.04,
      opacity: 0.25,
      grow: 2.4,
    }),
    [density],
  );

  return (
    <group position={[STAGE_X[1], 0, 0]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.015, 0]} receiveShadow material={trackMat}>
        <planeGeometry args={[HALF * 2, LANE * 2]} />
      </mesh>
      <InstancedTrees kind="avocado" items={trees} detail={density >= 1 ? 1 : 0.6} treadmill={TREE_HALF} onUniforms={onTreeUniforms} />
      <GrassTufts items={grass} treadmill={TREE_HALF} getOffset={getDistance} />
      <instancedMesh ref={shellRef} args={[getCrateShell(), crateMats.shell, crates.length]} frustumCulled={false} />
      <instancedMesh ref={fillRef} args={[getCrateFill(), crateMats.fruit, crates.length]} frustumCulled={false} />

      {/* tractor + trailer drive in the middle of the road */}
      <Tractor getDistance={getDistance} withCultivator={false} position={[TRACTOR_X, 0.02, 0]} />
      <CrateTrailer getDistance={getDistance} position={[TRACTOR_X - 5.05, 0, 0]} />
      <Emitter config={dust} position={[TRACTOR_X - 7.2, 0.2, 0]} />
    </group>
  );
}

/** Flatbed trailer stacked with full avocado crates. Faces +X; drawbar at the front. */
function CrateTrailer({ getDistance, position }: { getDistance: () => number; position: [number, number, number] }) {
  const m = getMaterials();
  const wheels = useRef<THREE.Group[]>([]);
  const shellRef = useRef<THREE.InstancedMesh>(null);
  const fillRef = useRef<THREE.InstancedMesh>(null);
  const L = 4.4;
  const W = 2.1;
  const layout = useMemo(() => {
    const list: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    for (let layer = 0; layer < 3; layer++)
      for (let ix = 0; ix < 7; ix++)
        for (let iz = 0; iz < 5; iz++) {
          if (layer === 2 && (ix + iz) % 3 === 0) continue;
          o.position.set(-L / 2 + 0.33 + ix * 0.6, 1.0 + layer * CRATE.h, -W / 2 + 0.26 + iz * 0.4);
          o.updateMatrix();
          list.push(o.matrix.clone());
        }
    return list;
  }, []);
  useLayoutEffect(() => {
    layout.forEach((mx, i) => {
      shellRef.current!.setMatrixAt(i, mx);
      fillRef.current!.setMatrixAt(i, mx);
    });
    shellRef.current!.instanceMatrix.needsUpdate = true;
    fillRef.current!.instanceMatrix.needsUpdate = true;
  }, [layout]);
  useFrame(() => {
    const d = getDistance();
    wheels.current.forEach((w, i) => w && (w.rotation.z = ((i % 2 === 0 ? 1 : -1) * d) / 0.5));
  });

  return (
    <group position={position}>
      {[-0.65, 0.65].map((x, i) =>
        [-1, 1].map((s, j) => (
          <Wheel
            key={`${i}${j}`}
            ref={(el) => {
              if (el) wheels.current[i * 2 + j] = el;
            }}
            radius={0.5}
            width={0.32}
            lugs={16}
            rim="gold"
            position={[x, 0.5, s * 0.95]}
            rotation-y={s < 0 ? Math.PI : 0}
          />
        )),
      )}
      <mesh position={[0, 0.72, 0]} material={m.chassis} castShadow>
        <boxGeometry args={[L - 0.2, 0.18, 0.9]} />
      </mesh>
      <RoundedBox args={[L, 0.12, W]} radius={0.03} position={[0, 0.93, 0]} material={m.wood} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 1.05, s * (W / 2)]} material={m.goldPaint}>
          <boxGeometry args={[L, 0.18, 0.05]} />
        </mesh>
      ))}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (L / 2 - 0.03), 1.4, sz * (W / 2)]} material={m.chassis}>
            <boxGeometry args={[0.06, 0.9, 0.06]} />
          </mesh>
        )),
      )}
      <mesh position={[L / 2 + 0.55, 0.68, 0]} rotation-z={0.04} material={m.chassis}>
        <boxGeometry args={[1.2, 0.09, 0.09]} />
      </mesh>
      <instancedMesh ref={shellRef} args={[getCrateShell(), m.crate, layout.length]} castShadow />
      <instancedMesh ref={fillRef} args={[getCrateFill(), m.avocado, layout.length]} />
      <mesh position={[-L / 2 - 0.02, 0.85, 0]} material={m.redLight}>
        <boxGeometry args={[0.03, 0.08, 1.6]} />
      </mesh>
    </group>
  );
}
