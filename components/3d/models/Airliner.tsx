"use client";

import { useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { getMaterials } from "./materials";

/** Procedural cargo/passenger jet in EMA livery. Nose points +X, wings along Z. Length ≈ 6. */
export function Airliner(props: Omit<ThreeElements["group"], "ref">) {
  const m = getMaterials();

  const geos = useMemo(() => {
    const fuselage = new THREE.CapsuleGeometry(0.42, 4.6, 8, 24).rotateZ(Math.PI / 2);
    // swept, tapered wing in the XZ plane
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.9, 0);
    wingShape.lineTo(-0.15, 3.1);
    wingShape.lineTo(-0.65, 3.1);
    wingShape.lineTo(-0.75, 0);
    wingShape.closePath();
    const wing = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    wing.rotateX(Math.PI / 2);
    const finShape = new THREE.Shape();
    finShape.moveTo(0.4, 0);
    finShape.lineTo(-0.55, 1.45);
    finShape.lineTo(-0.95, 1.45);
    finShape.lineTo(-0.8, 0);
    finShape.closePath();
    const fin = new THREE.ExtrudeGeometry(finShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
    const stabShape = new THREE.Shape();
    stabShape.moveTo(0.3, 0);
    stabShape.lineTo(-0.3, 1.2);
    stabShape.lineTo(-0.6, 1.2);
    stabShape.lineTo(-0.55, 0);
    stabShape.closePath();
    const stab = new THREE.ExtrudeGeometry(stabShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    stab.rotateX(Math.PI / 2);
    return { fuselage, wing, fin, stab };
  }, []);

  return (
    <group {...props}>
      <mesh geometry={geos.fuselage} material={m.whitePaint} castShadow />
      {/* belly + cheatline */}
      <mesh position={[0, -0.12, 0]} scale={[1, 0.75, 1.01]} rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.4, 4.5, 6, 20]} />
        <meshStandardMaterial color="#dfe3e6" roughness={0.35} metalness={0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.1, 0.05, s * 0.418]} material={m.leafPaint}>
          <boxGeometry args={[4.8, 0.06, 0.01]} />
        </mesh>
      ))}
      {/* passenger windows */}
      {[-1, 1].map((s) =>
        Array.from({ length: 16 }, (_, i) => (
          <mesh key={`${s}${i}`} position={[1.7 - i * 0.24, 0.17, s * 0.405]} material={m.charcoal}>
            <boxGeometry args={[0.08, 0.1, 0.02]} />
          </mesh>
        )),
      )}
      {/* cockpit */}
      <mesh position={[2.72, 0.17, 0]} rotation-z={-0.35} material={m.charcoal}>
        <boxGeometry args={[0.22, 0.12, 0.5]} />
      </mesh>
      {/* wings */}
      {[1, -1].map((s) => (
        <mesh
          key={s}
          geometry={geos.wing}
          position={[0.35, -0.18, s > 0 ? 0.2 : -0.2]}
          scale={[1, 1, s]}
          material={m.whitePaint}
          castShadow
        />
      ))}
      {/* winglets */}
      {[1, -1].map((s) => (
        <mesh key={`wl${s}`} position={[-0.5, 0.05, s * 3.32]} rotation-x={s * -0.25} material={m.leafPaint}>
          <boxGeometry args={[0.45, 0.45, 0.04]} />
        </mesh>
      ))}
      {/* engines */}
      {[1, -1].map((s) => (
        <group key={`e${s}`} position={[0.75, -0.5, s * 1.25]}>
          <mesh rotation-z={Math.PI / 2} material={m.whitePaint} castShadow>
            <cylinderGeometry args={[0.26, 0.22, 0.95, 20]} />
          </mesh>
          <mesh position-x={0.48} rotation-z={Math.PI / 2} material={m.charcoal}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 20]} />
          </mesh>
          <mesh position-x={0.47} rotation-z={Math.PI / 2} material={m.leafPaint}>
            <torusGeometry args={[0.24, 0.035, 8, 24]} />
          </mesh>
          <mesh position={[-0.05, 0.25, 0]} material={m.whitePaint}>
            <boxGeometry args={[0.6, 0.2, 0.06]} />
          </mesh>
        </group>
      ))}
      {/* tail */}
      <mesh geometry={geos.fin} position={[-2.0, 0.25, -0.03]} material={m.leafPaint} castShadow />
      <mesh position={[-2.55, 1.0, 0]} rotation-z={1.0} material={m.goldPaint}>
        <boxGeometry args={[0.9, 0.08, 0.075]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`h${s}`} geometry={geos.stab} position={[-2.2, 0.15, s > 0 ? 0.05 : -0.05]} scale={[1, 1, s]} material={m.whitePaint} />
      ))}
      {/* nav lights */}
      <mesh position={[-0.25, -0.1, 3.35]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#2ecc71" toneMapped={false} />
      </mesh>
      <mesh position={[-0.25, -0.1, -3.35]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#e74c3c" toneMapped={false} />
      </mesh>
    </group>
  );
}
