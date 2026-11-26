"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Tractor } from "../models/Tractor";
import { Emitter, type EmitterConfig } from "../Particles";
import { makeFieldMaterial } from "../fieldMaterial";
import { getCropGeometry } from "../plantGeometries";
import { getNoiseTexture, mulberry32, STAGE_X } from "../utils";
import { stageWeight, storyState } from "../story-store";
import { getMaterials } from "../models/materials";

const HALF = 18; // field half-length along X
const ROWS = 31;
const ROW_GAP = 0.8;

/**
 * Scene 1 — FARMING. A tractor in EMA livery cultivating rows of young crops.
 * Uses a treadmill: the field scrolls under the tractor so it can drive forever
 * while staying framed by the camera.
 */
export default function FarmScene({ density = 1 }: { density?: number }) {
  const distance = useRef(0);
  const lastTarget = useRef(0);

  const soilTex = useMemo(() => {
    const t = getNoiseTexture("soil", [112, 78, 52], 34, 8).clone();
    t.repeat.set(10, 7);
    t.needsUpdate = true;
    return t;
  }, []);
  const ridgeTex = useMemo(() => {
    const t = getNoiseTexture("ridge", [126, 88, 58], 30, 8).clone();
    t.repeat.set(1, 12);
    t.needsUpdate = true;
    return t;
  }, []);

  const crop = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
    const uniforms = makeFieldMaterial(mat, { half: HALF, sway: 0.35 });
    return { mat, uniforms };
  }, []);

  const perRow = Math.round(76 * density);
  const cropCount = ROWS * perRow;
  const cropRef = useRef<THREE.InstancedMesh>(null);
  const ridgeRef = useRef<THREE.InstancedMesh>(null);
  const ridgeGeo = useMemo(
    // half-cylinder (dome up) lying along X
    () => new THREE.CylinderGeometry(0.26, 0.26, HALF * 2, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2),
    [],
  );

  useLayoutEffect(() => {
    const rnd = mulberry32(11);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let k = 0;
    for (let r = 0; r < ROWS; r++) {
      const z = (r - (ROWS - 1) / 2) * ROW_GAP;
      o.position.set(0, 0, z);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 0.55, 1);
      o.updateMatrix();
      ridgeRef.current!.setMatrixAt(r, o.matrix);
      for (let i = 0; i < perRow; i++) {
        const x = -HALF + (i / perRow) * HALF * 2 + (rnd() - 0.5) * 0.12;
        const s = 0.5 + rnd() * 0.35;
        o.position.set(x, 0.1, z + (rnd() - 0.5) * 0.08);
        o.rotation.set(0, rnd() * Math.PI * 2, 0);
        o.scale.set(s, s * (0.9 + rnd() * 0.3), s);
        o.updateMatrix();
        cropRef.current!.setMatrixAt(k, o.matrix);
        cropRef.current!.setColorAt(k, c.setHSL(0.24 + (rnd() - 0.5) * 0.03, 0.55, 0.5 + (rnd() - 0.5) * 0.12));
        k++;
      }
    }
    ridgeRef.current!.instanceMatrix.needsUpdate = true;
    cropRef.current!.instanceMatrix.needsUpdate = true;
    if (cropRef.current!.instanceColor) cropRef.current!.instanceColor.needsUpdate = true;
  }, [perRow]);

  useFrame((state, dt) => {
    if (stageWeight(0) <= 0) return;
    // base cruise + a push from scroll velocity so the tractor reacts to the user
    const scrollVel = Math.abs(storyState.target - lastTarget.current) / Math.max(dt, 1e-3);
    lastTarget.current = storyState.target;
    const speed = 1.15 + Math.min(scrollVel * 12, 3);
    distance.current += dt * speed;
    crop.uniforms.uOffset.value = distance.current;
    crop.uniforms.uTime.value = state.clock.elapsedTime;
    soilTex.offset.x = (distance.current / (HALF * 2)) * soilTex.repeat.x;
    ridgeTex.offset.y = (distance.current / (HALF * 2)) * ridgeTex.repeat.y;
  });

  const getDistance = () => distance.current;

  const dust: EmitterConfig = useMemo(
    () => ({
      count: Math.round(110 * density),
      color: "#c9a77a",
      size: 1.1,
      life: [1.4, 2.8],
      spread: [0.25, 0.1, 1.15],
      velocity: [-1.4, 0.55, 0],
      velocityJitter: [0.4, 0.3, 0.35],
      gravity: -0.05,
      opacity: 0.32,
      grow: 2.4,
    }),
    [density],
  );
  const wheelDust: EmitterConfig = useMemo(
    () => ({ ...dust, count: Math.round(50 * density), size: 0.7, spread: [0.2, 0.05, 0.15], opacity: 0.25 }),
    [dust, density],
  );

  return (
    <group position={[STAGE_X[0], 0, 0]}>
      {/* tilled soil + ridges */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow>
        <planeGeometry args={[HALF * 2 + 6, ROWS * ROW_GAP + 4]} />
        <meshStandardMaterial map={soilTex} roughness={1} />
      </mesh>
      <instancedMesh ref={ridgeRef} args={[ridgeGeo, undefined, ROWS]} receiveShadow>
        <meshStandardMaterial map={ridgeTex} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={cropRef} args={[getCropGeometry(), crop.mat, cropCount]} frustumCulled={false} />

      <Tractor getDistance={getDistance} position={[0, 0.02, 0.4]} />
      <Emitter config={dust} position={[-2.5, 0.25, 0.4]} />
      <Emitter config={wheelDust} position={[-1.4, 0.1, 1.38]} />
      <Emitter config={wheelDust} position={[-1.4, 0.1, -0.58]} />

      <Homestead />
    </group>
  );
}

/** A small farmstead in the background so "farm" reads instantly. */
function Homestead() {
  const m = getMaterials();
  return (
    <group position={[-17, 0, -30]} rotation-y={0.35}>
      {/* barn */}
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow material={m.whitePaint}>
        <boxGeometry args={[6, 3.2, 4]} />
      </mesh>
      {/* gable roof: triangular prism, apex up, flattened */}
      <mesh position={[0, 4.03, 0]} rotation-x={-Math.PI / 2} scale={[1, 1, 0.45]} castShadow material={m.leafPaint}>
        <cylinderGeometry args={[3.7, 3.7, 4.3, 3]} />
      </mesh>
      <mesh position={[0, 1.2, 2.02]} material={m.leafDarkPaint}>
        <boxGeometry args={[1.8, 2.4, 0.06]} />
      </mesh>
      {/* silos */}
      {[0, 1].map((i) => (
        <group key={i} position={[4.6 + i * 2.3, 0, -0.6]}>
          <mesh position-y={2.8} castShadow material={m.steel}>
            <cylinderGeometry args={[1, 1, 5.6, 28]} />
          </mesh>
          <mesh position-y={6.05} castShadow material={m.leafPaint}>
            <coneGeometry args={[1.08, 0.95, 28]} />
          </mesh>
          {[1.2, 2.4, 3.6, 4.8].map((y) => (
            <mesh key={y} position-y={y} material={m.darkSteel}>
              <torusGeometry args={[1.005, 0.025, 6, 40]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
