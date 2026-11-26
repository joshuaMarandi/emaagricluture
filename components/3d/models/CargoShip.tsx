"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import type { ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { brand } from "@/lib/brand";

const CONTAINER_COLORS = [brand.leaf, brand.gold, "#f2f2ec", brand.forest, brand.soil, brand.leafDark];

/** Container ship carrying EMA-coloured containers. Bow points +X. Length ≈ 6. */
export function CargoShip(props: Omit<ThreeElements["group"], "ref">) {
  const m = getMaterials();
  const containers = useRef<THREE.InstancedMesh>(null);

  const hull = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-3, -0.55);
    s.lineTo(2.1, -0.55);
    s.quadraticCurveTo(3.1, -0.2, 3.25, 0);
    s.quadraticCurveTo(3.1, 0.2, 2.1, 0.55);
    s.lineTo(-3, 0.55);
    s.quadraticCurveTo(-3.2, 0, -3, -0.55);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); // shape XY → XZ, extrude along +Y
    return g;
  }, []);

  const rows = 9;
  const cols = 4;
  const tiers = 3;
  const count = rows * cols * tiers;

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let k = 0;
    for (let t = 0; t < tiers; t++)
      for (let r = 0; r < rows; r++)
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          o.position.set(-1.75 + r * 0.46, 0.92 + t * 0.24, -0.36 + cIdx * 0.24);
          // fewer containers on the top tier near the bow for a natural silhouette
          const show = !(t === 2 && (r > 6 || (r + cIdx) % 3 === 0));
          o.scale.setScalar(show ? 1 : 0);
          o.updateMatrix();
          containers.current!.setMatrixAt(k, o.matrix);
          containers.current!.setColorAt(k, c.set(CONTAINER_COLORS[(r * 7 + cIdx * 3 + t * 5) % CONTAINER_COLORS.length]));
          k++;
        }
    containers.current!.instanceMatrix.needsUpdate = true;
    if (containers.current!.instanceColor) containers.current!.instanceColor.needsUpdate = true;
  }, [count]);

  return (
    <group {...props}>
      <mesh geometry={hull} material={m.charcoal} castShadow />
      <mesh position={[0.1, 0.12, 0]}>
        <boxGeometry args={[5.9, 0.12, 1.12]} />
        <meshStandardMaterial color="#9b3b2c" roughness={0.6} />
      </mesh>
      <mesh position={[0.1, 0.74, 0]} material={m.leafPaint}>
        <boxGeometry args={[6.0, 0.05, 1.14]} />
      </mesh>
      <instancedMesh ref={containers} args={[undefined, undefined, count]} castShadow>
        <boxGeometry args={[0.44, 0.22, 0.22]} />
        <meshStandardMaterial roughness={0.55} metalness={0.25} />
      </instancedMesh>
      {/* bridge */}
      <mesh position={[-2.5, 1.25, 0]} material={m.whitePaint} castShadow>
        <boxGeometry args={[0.55, 1.0, 1.0]} />
      </mesh>
      <mesh position={[-2.5, 1.6, 0]} material={m.charcoal}>
        <boxGeometry args={[0.57, 0.12, 1.02]} />
      </mesh>
      <mesh position={[-2.5, 1.8, 0]} material={m.whitePaint}>
        <boxGeometry args={[0.6, 0.06, 1.3]} />
      </mesh>
      <mesh position={[-2.85, 1.65, 0]} material={m.leafPaint}>
        <cylinderGeometry args={[0.12, 0.14, 0.6, 12]} />
      </mesh>
    </group>
  );
}
