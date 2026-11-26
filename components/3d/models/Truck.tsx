"use client";

import { useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { Wheel } from "./Wheel";
import { brand } from "@/lib/brand";

/** Cab side profile (x forward). */
function cabGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.95);
  s.lineTo(1.75, 0.95);
  s.lineTo(1.85, 1.75);
  s.quadraticCurveTo(1.82, 2.6, 1.45, 2.72);
  s.lineTo(0.05, 2.75);
  s.lineTo(0, 2.7);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 2.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -1.05);
  g.computeVertexNormals();
  return g;
}

/**
 * Refrigerated box truck in EMA livery (cab-over style). Faces +X; the rear
 * doors are at -X. `doorsOpen` swings the rear doors for loading.
 */
export function Truck({ doorsOpen = false, ...props }: Omit<ThreeElements["group"], "ref"> & { doorsOpen?: boolean }) {
  const m = getMaterials();
  const logo = useTexture("/brand/logo-sm.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  const cab = useMemo(() => cabGeometry(), []);
  const BOX_L = 5.6;
  const BOX_X = -1.15; // box centre

  return (
    <group {...props}>
      {/* chassis */}
      <mesh position={[0.2, 0.62, 0]} material={m.chassis} castShadow>
        <boxGeometry args={[7.6, 0.28, 1.0]} />
      </mesh>
      {/* wheels: single front, dual rear */}
      {[-1, 1].map((s) => (
        <Wheel key={`f${s}`} radius={0.5} width={0.3} lugs={0} rim="steel" position={[2.65, 0.5, s * 1.0]} rotation-y={s < 0 ? Math.PI : 0} />
      ))}
      {[-1, 1].map((s) => (
        <Wheel key={`r${s}`} radius={0.5} width={0.28} lugs={0} rim="steel" dual position={[-2.3, 0.5, s * 1.12]} rotation-y={s < 0 ? Math.PI : 0} />
      ))}
      {/* cab */}
      <group position={[1.9, 0, 0]}>
        <mesh geometry={cab} material={m.whiteTruckPaint} castShadow receiveShadow />
        {/* windscreen + side windows */}
        <mesh position={[1.86, 2.18, 0]} rotation-z={-0.12} material={m.tintedGlass}>
          <boxGeometry args={[0.04, 0.82, 1.9]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[1.05, 2.25, s * 1.12]} material={m.tintedGlass}>
            <boxGeometry args={[1.1, 0.72, 0.02]} />
          </mesh>
        ))}
        {/* grille, bumper, lights */}
        <mesh position={[1.86, 1.35, 0]} material={m.chassis}>
          <boxGeometry args={[0.04, 0.55, 1.4]} />
        </mesh>
        <RoundedBox args={[0.22, 0.3, 2.25]} radius={0.05} position={[1.85, 0.95, 0]} material={m.darkSteel} castShadow />
        {[-1, 1].map((s) => (
          <mesh key={`h${s}`} position={[1.87, 1.25, s * 0.85]} material={m.headlight}>
            <boxGeometry args={[0.03, 0.18, 0.3]} />
          </mesh>
        ))}
        {/* green cab stripe */}
        {[-1, 1].map((s) => (
          <mesh key={`st${s}`} position={[0.9, 1.4, s * 1.115]} material={m.leafPaint}>
            <boxGeometry args={[1.8, 0.14, 0.01]} />
          </mesh>
        ))}
        {/* mirrors */}
        {[-1, 1].map((s) => (
          <group key={`m${s}`} position={[1.75, 2.2, s * 1.25]}>
            <mesh position={[0, 0, s * 0.1]} material={m.chassis}>
              <boxGeometry args={[0.03, 0.03, 0.25]} />
            </mesh>
            <RoundedBox args={[0.05, 0.4, 0.16]} radius={0.02} position={[0, -0.1, s * 0.24]} material={m.chassis} />
          </group>
        ))}
        <mesh position={[0.6, 0.85, 1.06]} material={m.darkSteel}>
          <boxGeometry args={[0.35, 0.05, 0.2]} />
        </mesh>
      </group>

      {/* insulated box body */}
      <RoundedBox args={[BOX_L, 2.65, 2.4]} radius={0.06} smoothness={3} position={[BOX_X, 2.1, 0]} material={m.whitePaint} castShadow receiveShadow />
      {/* livery: bold green band + gold stripe + logo, both sides */}
      {[-1, 1].map((s) => (
        <group key={`lv${s}`} position={[BOX_X, 0, s * 1.205]} rotation-y={s < 0 ? Math.PI : 0}>
          <mesh position={[0, 1.15, 0]}>
            <planeGeometry args={[BOX_L - 0.1, 0.5]} />
            <meshStandardMaterial color={brand.leaf} roughness={0.35} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <mesh position={[0, 1.47, 0]}>
            <planeGeometry args={[BOX_L - 0.1, 0.1]} />
            <meshStandardMaterial color={brand.gold} roughness={0.35} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <mesh position={[0.4, 2.45, 0]}>
            <planeGeometry args={[2.3, 1.12]} />
            <meshStandardMaterial map={logo} transparent roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        </group>
      ))}
      {/* reefer unit on the front of the box */}
      <RoundedBox args={[0.3, 0.8, 1.6]} radius={0.05} position={[BOX_X + BOX_L / 2 + 0.15, 3.0, 0]} material={m.darkSteel} />
      {/* rear doors */}
      {[-1, 1].map((s) => (
        <group key={`d${s}`} position={[BOX_X - BOX_L / 2 - 0.02, 2.08, s * 1.18]} rotation-y={doorsOpen ? s * -1.45 : 0}>
          <mesh position={[0, 0, -s * 0.58]} material={m.whitePaint} castShadow>
            <boxGeometry args={[0.05, 2.5, 1.16]} />
          </mesh>
          <mesh position={[-0.03, 0, -s * 0.58]} material={m.chrome}>
            <boxGeometry args={[0.03, 2.3, 0.05]} />
          </mesh>
        </group>
      ))}
      {/* tail lights */}
      {[-1, 1].map((s) => (
        <mesh key={`tl${s}`} position={[BOX_X - BOX_L / 2 - 0.05, 0.85, s * 1.0]} material={m.redLight}>
          <boxGeometry args={[0.03, 0.14, 0.24]} />
        </mesh>
      ))}
    </group>
  );
}
