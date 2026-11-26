"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Combine, COMBINE_HEADER_HALF_WIDTH, COMBINE_HEADER_X, COMBINE_SPOUT } from "../models/Combine";
import { Tractor } from "../models/Tractor";
import { Wheel } from "../models/Wheel";
import { getMaterials } from "../models/materials";
import { Emitter, type EmitterConfig } from "../Particles";
import { makeFieldMaterial } from "../fieldMaterial";
import { getWheatGeometry } from "../plantGeometries";
import { getNoiseTexture, mulberry32, STAGE_X } from "../utils";
import { stageWeight } from "../story-store";

const HALF = 18;
const Z_MIN = -13;
const Z_MAX = 11;
const TRAILER_Z = 4.4;

/**
 * Scene 2 — HARVESTING. A combine cuts a swath through ripe grain; the cut crop
 * becomes stubble, grain streams from the auger into a trailer alongside.
 */
export default function HarvestScene({ density = 1 }: { density?: number }) {
  const distance = useRef(0);
  const m = getMaterials();

  const groundTex = useMemo(() => {
    const t = getNoiseTexture("stubble", [176, 146, 92], 30, 8).clone();
    t.repeat.set(10, 7);
    t.needsUpdate = true;
    return t;
  }, []);

  const wheat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
    const uniforms = makeFieldMaterial(mat, { half: HALF, sway: 0.12, cut: true });
    uniforms.uCutX.value = COMBINE_HEADER_X + 0.1;
    uniforms.uLaneMin.value = -COMBINE_HEADER_HALF_WIDTH;
    uniforms.uLaneMax.value = COMBINE_HEADER_HALF_WIDTH;
    return { mat, uniforms };
  }, []);

  const count = Math.round(13000 * density);
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const rnd = mulberry32(23);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // stubble side (z > lane) gets fewer instances — they're short anyway
      let z = Z_MIN + rnd() * (Z_MAX - Z_MIN);
      if (z > COMBINE_HEADER_HALF_WIDTH && rnd() < 0.55) z = Z_MIN + rnd() * (COMBINE_HEADER_HALF_WIDTH - Z_MIN);
      const x = -HALF + rnd() * HALF * 2;
      const s = 0.85 + rnd() * 0.35;
      o.position.set(x, 0, z);
      o.rotation.set((rnd() - 0.5) * 0.18, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.18);
      o.scale.set(s, s * (0.9 + rnd() * 0.25), s);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(i, c.setHSL(0.11 + (rnd() - 0.5) * 0.02, 0.55, 0.62 + (rnd() - 0.5) * 0.14));
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [count]);

  useFrame((state, dt) => {
    if (stageWeight(1) <= 0) return;
    distance.current += dt * 1.3;
    wheat.uniforms.uOffset.value = distance.current;
    wheat.uniforms.uTime.value = state.clock.elapsedTime;
    groundTex.offset.x = (distance.current / (HALF * 2)) * groundTex.repeat.x;
  });

  const getDistance = () => distance.current;

  const chaff: EmitterConfig = useMemo(
    () => ({
      count: Math.round(140 * density),
      color: "#e2c88a",
      size: 1.3,
      life: [1.6, 3.2],
      spread: [0.3, 0.3, 1.0],
      velocity: [-1.8, 0.6, 0],
      velocityJitter: [0.5, 0.35, 0.5],
      gravity: -0.04,
      opacity: 0.3,
      grow: 2.6,
    }),
    [density],
  );
  const headerDust: EmitterConfig = useMemo(
    () => ({
      count: Math.round(120 * density),
      color: "#ead9a8",
      size: 0.8,
      life: [0.9, 1.8],
      spread: [0.2, 0.15, COMBINE_HEADER_HALF_WIDTH],
      velocity: [-0.4, 0.6, 0],
      velocityJitter: [0.3, 0.3, 0.2],
      opacity: 0.28,
      grow: 2,
    }),
    [density],
  );
  const grain: EmitterConfig = useMemo(
    () => ({
      count: Math.round(220 * density),
      color: "#f0c25a",
      size: 0.16,
      life: [0.7, 0.95],
      spread: [0.08, 0.05, 0.08],
      velocity: [-0.2, -0.3, 0.35],
      velocityJitter: [0.12, 0.1, 0.12],
      gravity: 6,
      opacity: 1,
      grow: 0,
    }),
    [density],
  );

  return (
    <group position={[STAGE_X[1], 0, 0]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, (Z_MIN + Z_MAX) / 2]} receiveShadow>
        <planeGeometry args={[HALF * 2 + 6, Z_MAX - Z_MIN + 4]} />
        <meshStandardMaterial map={groundTex} roughness={1} />
      </mesh>
      <instancedMesh ref={ref} args={[getWheatGeometry(), wheat.mat, count]} frustumCulled={false} />

      <Combine getDistance={getDistance} />
      <Emitter config={chaff} position={[-3.3, 1.3, 0]} />
      <Emitter config={headerDust} position={[COMBINE_HEADER_X - 0.1, 0.6, 0]} />
      <Emitter config={grain} position={COMBINE_SPOUT} />

      {/* grain trailer + tractor running alongside on the stubble */}
      <group position={[-3.6, 0, TRAILER_Z]}>
        <GrainTrailer getDistance={getDistance} />
        <Tractor getDistance={getDistance} withCultivator={false} position={[4.1, 0.02, 0]} />
        <mesh position={[2.55, 0.75, 0]} rotation-z={0.06} material={m.charcoal}>
          <boxGeometry args={[1.4, 0.08, 0.08]} />
        </mesh>
      </group>
    </group>
  );
}

function GrainTrailer({ getDistance }: { getDistance: () => number }) {
  const m = getMaterials();
  const wheels = useRef<THREE.Group[]>([]);
  const heap = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const d = getDistance();
    wheels.current.forEach((w) => w && (w.rotation.z = -d / 0.55));
    if (heap.current) heap.current.scale.y = 0.55 + Math.sin(state.clock.elapsedTime * 0.25) * 0.04;
  });
  return (
    <group>
      {[-0.9, 0.9].map((x, i) =>
        [-1, 1].map((s, j) => (
          <Wheel
            key={`${i}${j}`}
            ref={(el) => {
              if (el) wheels.current[i * 2 + j] = el;
            }}
            radius={0.55}
            width={0.38}
            lugs={14}
            rim="steel"
            position={[x, 0.55, s * 1.05]}
          />
        )),
      )}
      <mesh position={[0, 0.95, 0]} material={m.charcoal}>
        <boxGeometry args={[3.6, 0.15, 1.6]} />
      </mesh>
      {/* open-top bin: 4 walls + floor */}
      <RoundedBox args={[3.8, 0.1, 2.2]} radius={0.03} position={[0, 1.1, 0]} material={m.goldPaint} />
      {[-1, 1].map((s) => (
        <RoundedBox key={`l${s}`} args={[3.8, 1.25, 0.1]} radius={0.03} position={[0, 1.72, s * 1.1]} material={m.goldPaint} castShadow />
      ))}
      {[-1, 1].map((s) => (
        <RoundedBox key={`e${s}`} args={[0.1, 1.25, 2.2]} radius={0.03} position={[s * 1.9, 1.72, 0]} material={m.goldPaint} castShadow />
      ))}
      <mesh position={[0, 1.6, 1.16]} material={m.whitePaint}>
        <boxGeometry args={[3.0, 0.16, 0.02]} />
      </mesh>
      {/* grain heap */}
      <mesh ref={heap} position={[0, 2.05, 0]} scale={[1.75, 0.55, 1.0]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#e5b552" roughness={0.9} />
      </mesh>
    </group>
  );
}
