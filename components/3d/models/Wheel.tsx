"use client";

import { forwardRef, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { getMaterials } from "./materials";

type WheelProps = {
  radius: number;
  width: number;
  /** rim paint */
  rim?: "gold" | "steel" | "white";
  lugs?: number;
  /** dual rear wheels (trucks) */
  dual?: boolean;
} & Omit<ThreeElements["group"], "ref">;

const tyreCache = new Map<string, THREE.BufferGeometry>();
/** Tyre carcass with rounded shoulders (lathe), axis = Z. */
function tyreGeometry(r: number, w: number) {
  const key = `${r}-${w}`;
  const hit = tyreCache.get(key);
  if (hit) return hit;
  const ri = r * 0.64; // bead
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // across the width
    const y = -w / 2 + t * w;
    const shoulder = Math.sin(Math.PI * t);
    pts.push(new THREE.Vector2(ri + (r * 0.93 - ri) * Math.pow(shoulder, 0.35), y));
  }
  const g = new THREE.LatheGeometry(pts, 48);
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  tyreCache.set(key, g);
  return g;
}

/**
 * Agricultural / truck tyre: rounded carcass, chevron tread lugs, dished painted
 * rim with hub and wheel nuts. Axis is local Z; spin with rotation.z.
 */
export const Wheel = forwardRef<THREE.Group, WheelProps>(function Wheel({ radius, width, rim = "gold", lugs = 24, dual = false, ...props }, ref) {
  const m = getMaterials();
  const lugRef = useRef<THREE.InstancedMesh>(null);
  const count = lugs * 2;
  const lugGeo = useMemo(() => new THREE.BoxGeometry(radius * 0.13, radius * 0.1, width * 0.5), [radius, width]);
  const tyre = useMemo(() => tyreGeometry(radius, width), [radius, width]);

  useLayoutEffect(() => {
    const mesh = lugRef.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2;
      for (const side of [-1, 1]) {
        const aa = a + side * 0.06;
        o.position.set(Math.cos(aa) * (radius * 0.955), Math.sin(aa) * (radius * 0.955), side * width * 0.23);
        o.rotation.set(0, side * 0.6, aa);
        o.updateMatrix();
        mesh.setMatrixAt(k++, o.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [lugs, radius, width]);

  const rimMat = rim === "gold" ? m.goldPaint : rim === "white" ? m.whitePaint : m.steel;
  const rimR = radius * 0.6;
  const face = (s: number) => (
    <group key={s} position-z={s * width * 0.32} rotation-x={Math.PI / 2}>
      {/* dished rim */}
      <mesh material={rimMat} castShadow>
        <cylinderGeometry args={[rimR, rimR * 0.92, width * 0.18, 36, 1, true]} />
      </mesh>
      <mesh position-y={s * width * 0.06} material={rimMat}>
        <cylinderGeometry args={[rimR * 0.9, rimR * 0.9, 0.03, 36]} />
      </mesh>
      {/* centre disc + hub */}
      <mesh position-y={s * width * 0.09} material={rimMat}>
        <cylinderGeometry args={[radius * 0.36, radius * 0.4, 0.05, 28]} />
      </mesh>
      <mesh position-y={s * width * 0.13} material={m.darkSteel}>
        <cylinderGeometry args={[radius * 0.13, radius * 0.16, 0.09, 16]} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * radius * 0.24, s * width * 0.13, Math.sin(a) * radius * 0.24]} material={m.chrome}>
            <cylinderGeometry args={[radius * 0.025, radius * 0.025, 0.04, 6]} />
          </mesh>
        );
      })}
      {/* rim holes */}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        return (
          <mesh key={`h${i}`} position={[Math.cos(a) * radius * 0.48, s * width * 0.1, Math.sin(a) * radius * 0.48]} material={m.chassis}>
            <cylinderGeometry args={[radius * 0.06, radius * 0.06, 0.06, 12]} />
          </mesh>
        );
      })}
    </group>
  );

  return (
    <group ref={ref} {...props}>
      <mesh geometry={tyre} material={m.rubber} castShadow receiveShadow />
      {dual && <mesh geometry={tyre} material={m.rubber} position-z={-width * 1.05} castShadow />}
      <instancedMesh ref={lugRef} args={[lugGeo, m.rubber, count]} castShadow />
      {face(1)}
      {!dual && face(-1)}
    </group>
  );
});
