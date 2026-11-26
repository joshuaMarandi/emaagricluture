"use client";

import { useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { Wheel } from "./Wheel";

type CombineProps = Omit<ThreeElements["group"], "ref"> & { getDistance: () => number };

const FRONT_R = 0.98;
const REAR_R = 0.58;
export const COMBINE_HEADER_X = 4.55; // cutter bar position (local X)
export const COMBINE_HEADER_HALF_WIDTH = 2.7;
/** auger spout position (local), for the grain stream */
export const COMBINE_SPOUT: [number, number, number] = [-3.58, 3.5, 3.64];

/** Procedural combine harvester in EMA livery. Faces +X. */
export function Combine({ getDistance, ...props }: CombineProps) {
  const m = getMaterials();
  const reel = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Group[]>([]);
  const body = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const d = getDistance();
    if (reel.current) reel.current.rotation.z = -state.clock.elapsedTime * 1.6;
    wheels.current.forEach((w, i) => w && (w.rotation.z = -d / (i < 2 ? FRONT_R : REAR_R)));
    if (body.current) body.current.position.y = Math.sin(d * 3.1) * 0.012;
    if (beacon.current) beacon.current.rotation.y = state.clock.elapsedTime * 5;
  });

  return (
    <group {...props}>
      {[
        [1.05, FRONT_R, 1.5, FRONT_R, 0.72],
        [1.05, FRONT_R, -1.5, FRONT_R, 0.72],
        [-2.3, REAR_R, 1.25, REAR_R, 0.42],
        [-2.3, REAR_R, -1.25, REAR_R, 0.42],
      ].map(([x, y, z, r, w], i) => (
        <Wheel
          key={i}
          ref={(el) => {
            if (el) wheels.current[i] = el;
          }}
          radius={r}
          width={w}
          lugs={i < 2 ? 26 : 16}
          position={[x, y, z]}
        />
      ))}

      <group ref={body}>
        {/* main body */}
        <RoundedBox args={[4.8, 2.3, 2.5]} radius={0.22} smoothness={4} position={[-0.6, 2.05, 0]} material={m.leafPaint} castShadow receiveShadow />
        {/* white livery band */}
        <mesh position={[-0.6, 1.55, 0]} material={m.whitePaint}>
          <boxGeometry args={[4.82, 0.22, 2.52]} />
        </mesh>
        <mesh position={[-0.6, 1.2, 0]} material={m.charcoal}>
          <boxGeometry args={[4.6, 0.3, 2.3]} />
        </mesh>
        {/* grain tank */}
        <RoundedBox args={[2.6, 1.0, 2.4]} radius={0.12} position={[-1.0, 3.65, 0]} material={m.leafPaint} castShadow />
        <mesh position={[-1.0, 4.16, 0]} material={m.charcoal}>
          <boxGeometry args={[2.4, 0.04, 2.2]} />
        </mesh>
        {/* engine louvres */}
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[-2.0 + i * 0.22, 2.3, 1.26]} material={m.charcoal}>
            <boxGeometry args={[0.09, 0.8, 0.02]} />
          </mesh>
        ))}
        {/* exhaust */}
        <mesh position={[-2.4, 3.9, -0.8]} material={m.charcoal} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 1.4, 12]} />
        </mesh>

        {/* cab */}
        <group position={[1.85, 3.55, 0]}>
          <RoundedBox args={[1.5, 0.3, 1.7]} radius={0.06} position={[0, -0.75, 0]} material={m.leafPaint} />
          <mesh material={m.glass}>
            <boxGeometry args={[1.42, 1.25, 1.62]} />
          </mesh>
          {[
            [0.7, 0.8],
            [0.7, -0.8],
            [-0.7, 0.8],
            [-0.7, -0.8],
          ].map(([x, z], i) => (
            <mesh key={i} position={[x, 0, z]} material={m.charcoal}>
              <boxGeometry args={[0.06, 1.28, 0.06]} />
            </mesh>
          ))}
          <RoundedBox args={[1.7, 0.16, 1.9]} radius={0.06} position={[0, 0.7, 0]} material={m.whitePaint} castShadow />
          <RoundedBox args={[0.4, 0.45, 0.45]} radius={0.05} position={[-0.2, -0.35, 0]} material={m.seat} />
          {[-0.55, 0.55].map((z) => (
            <mesh key={z} position={[0.72, 0.64, z]} rotation-z={-Math.PI / 2} material={m.headlight}>
              <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
            </mesh>
          ))}
          <mesh ref={beacon} position={[-0.4, 0.86, 0]} material={m.goldPaint}>
            <cylinderGeometry args={[0.07, 0.09, 0.14, 8]} />
          </mesh>
        </group>
        {/* ladder */}
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[0.8, 0.6 + i * 0.38, 1.38]} material={m.charcoal}>
            <boxGeometry args={[0.5, 0.04, 0.06]} />
          </mesh>
        ))}

        {/* feeder house */}
        <mesh position={[2.85, 1.25, 0]} rotation-z={-0.42} material={m.leafDarkPaint} castShadow>
          <boxGeometry args={[1.9, 0.75, 1.35]} />
        </mesh>

        {/* unloading auger, swung out over the trailer */}
        <group position={[-1.4, 3.75, 1.05]} rotation={[0, -0.7, 0]}>
          <mesh position={[0, 0.15, 1.65]} rotation-x={Math.PI / 2 - 0.09} material={m.leafPaint} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 3.4, 14]} />
          </mesh>
          {/* downward spout */}
          <mesh position={[0, 0.02, 3.38]} material={m.charcoal}>
            <cylinderGeometry args={[0.16, 0.12, 0.4, 12]} />
          </mesh>
        </group>
      </group>

      {/* header (cutting platform) */}
      <group position={[COMBINE_HEADER_X - 0.6, 0, 0]}>
        <mesh position={[0, 0.42, 0]} material={m.leafPaint} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.34, COMBINE_HEADER_HALF_WIDTH * 2]} />
        </mesh>
        <mesh position={[-0.55, 0.8, 0]} material={m.leafPaint} castShadow>
          <boxGeometry args={[0.2, 0.8, COMBINE_HEADER_HALF_WIDTH * 2]} />
        </mesh>
        {/* cutter bar */}
        <mesh position={[0.66, 0.26, 0]} material={m.chrome}>
          <boxGeometry args={[0.12, 0.05, COMBINE_HEADER_HALF_WIDTH * 2]} />
        </mesh>
        {/* crop dividers */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.75, 0.42, s * COMBINE_HEADER_HALF_WIDTH]} rotation-z={-Math.PI / 2} material={m.leafPaint} castShadow>
            <coneGeometry args={[0.2, 0.9, 12]} />
          </mesh>
        ))}
        {/* auger trough */}
        <mesh position={[-0.1, 0.6, 0]} rotation-x={Math.PI / 2} material={m.darkSteel}>
          <cylinderGeometry args={[0.16, 0.16, COMBINE_HEADER_HALF_WIDTH * 2 - 0.2, 14]} />
        </mesh>
        {/* reel arms */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.05, 1.2, s * (COMBINE_HEADER_HALF_WIDTH - 0.05)]} rotation-z={-0.5} material={m.charcoal}>
            <boxGeometry args={[1.4, 0.08, 0.08]} />
          </mesh>
        ))}
        {/* rotating reel */}
        <group ref={reel} position={[0.5, 1.15, 0]}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <group key={i}>
                <mesh position={[Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0]} material={m.goldPaint}>
                  <boxGeometry args={[0.06, 0.06, COMBINE_HEADER_HALF_WIDTH * 2 - 0.3]} />
                </mesh>
                {/* tines */}
                {Array.from({ length: 9 }, (_, j) => (
                  <mesh
                    key={j}
                    position={[Math.cos(a) * 0.72, Math.sin(a) * 0.72, -2.2 + j * 0.55]}
                    rotation-z={a}
                    material={m.charcoal}
                  >
                    <boxGeometry args={[0.24, 0.015, 0.015]} />
                  </mesh>
                ))}
              </group>
            );
          })}
          {[-1, 1].map((s) => (
            <mesh key={s} position-z={s * (COMBINE_HEADER_HALF_WIDTH - 0.15)} material={m.charcoal}>
              <torusGeometry args={[0.6, 0.03, 6, 24]} />
            </mesh>
          ))}
          <mesh rotation-x={Math.PI / 2} material={m.darkSteel}>
            <cylinderGeometry args={[0.07, 0.07, COMBINE_HEADER_HALF_WIDTH * 2 - 0.2, 10]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
