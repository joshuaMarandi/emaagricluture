"use client";

import { forwardRef, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { getMaterials } from "./materials";

type WheelProps = {
  radius: number;
  width: number;
  /** "logo" = white ring + green hub like the EMA logo; "steel" = grey rim */
  rim?: "logo" | "steel";
  lugs?: number;
} & Omit<ThreeElements["group"], "ref">;

/**
 * Agricultural tyre with chevron tread lugs. Axis is local Z; spin it with rotation.z.
 */
export const Wheel = forwardRef<THREE.Group, WheelProps>(function Wheel(
  { radius, width, rim = "logo", lugs = 22, ...props },
  ref,
) {
  const m = getMaterials();
  const lugRef = useRef<THREE.InstancedMesh>(null);
  const count = lugs * 2;

  const lugGeo = useMemo(() => new THREE.BoxGeometry(radius * 0.16, radius * 0.12, width * 0.52), [radius, width]);

  useLayoutEffect(() => {
    const mesh = lugRef.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2;
      for (const side of [-1, 1]) {
        const off = side * width * 0.24;
        const aa = a + side * 0.07; // stagger → chevron
        o.position.set(Math.cos(aa) * (radius - 0.01), Math.sin(aa) * (radius - 0.01), off);
        o.rotation.set(0, side * 0.55, aa);
        o.updateMatrix();
        mesh.setMatrixAt(k++, o.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [lugs, radius, width]);

  const rimMat = rim === "logo" ? m.whitePaint : m.steel;
  const hubMat = rim === "logo" ? m.leafPaint : m.darkSteel;

  return (
    <group ref={ref} {...props}>
      {/* tyre body */}
      <mesh rotation-x={Math.PI / 2} castShadow receiveShadow material={m.rubber}>
        <cylinderGeometry args={[radius * 0.93, radius * 0.93, width, 40, 1]} />
      </mesh>
      {/* sidewall bulge */}
      {[-1, 1].map((s) => (
        <mesh key={s} position-z={(s * width) / 2} material={m.rubber}>
          <torusGeometry args={[radius * 0.8, radius * 0.12, 10, 40]} />
        </mesh>
      ))}
      <instancedMesh ref={lugRef} args={[lugGeo, m.rubber, count]} castShadow />
      {/* rims both sides */}
      {[-1, 1].map((s) => (
        <group key={s} position-z={s * (width / 2 + 0.005)} rotation-x={Math.PI / 2}>
          <mesh material={rimMat}>
            <cylinderGeometry args={[radius * 0.62, radius * 0.62, 0.04, 36]} />
          </mesh>
          <mesh position-y={s * 0.025} material={hubMat}>
            <cylinderGeometry args={[radius * 0.36, radius * 0.4, 0.05, 32]} />
          </mesh>
          <mesh position-y={s * 0.05} material={m.charcoal}>
            <cylinderGeometry args={[radius * 0.12, radius * 0.14, 0.06, 16]} />
          </mesh>
          {/* lug nuts */}
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * radius * 0.22, s * 0.065, Math.sin(a) * radius * 0.22]}
                material={m.chrome}
              >
                <cylinderGeometry args={[0.025, 0.025, 0.03, 6]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
});
