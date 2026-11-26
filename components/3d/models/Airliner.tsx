"use client";

import { useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { brand } from "@/lib/brand";

/** Fuselage profile (radius along the length), lathed and laid along +X (nose at +X). */
function fuselageGeometry() {
  const L = 6;
  const pts: THREE.Vector2[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const t = i / N; // 0 = tail, 1 = nose
    let r: number;
    if (t < 0.22) r = 0.06 + (0.42 - 0.06) * Math.pow(t / 0.22, 0.75); // tail cone
    else if (t < 0.86) r = 0.42;
    else r = 0.42 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.86) / 0.14, 2))); // rounded nose
    pts.push(new THREE.Vector2(Math.max(r, 0.002), t * L - L / 2));
  }
  const g = new THREE.LatheGeometry(pts, 32);
  g.rotateZ(-Math.PI / 2); // lathe axis Y → X, nose +X
  // lift the tail cone (upswept tail like a real airliner)
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    if (x < -1.7) p.setY(i, p.getY(i) + Math.pow((-1.7 - x) / 1.3, 2) * 0.28);
  }
  g.computeVertexNormals();
  return g;
}

function wingGeometry(span: number, root: number, tip: number, sweep: number, thick: number) {
  const s = new THREE.Shape();
  s.moveTo(root / 2, 0);
  s.lineTo(-sweep + tip / 2, span);
  s.lineTo(-sweep - tip / 2, span);
  s.lineTo(-root / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.45, bevelThickness: thick * 0.45, bevelSegments: 2 });
  g.translate(0, 0, -thick / 2);
  g.rotateX(Math.PI / 2); // span along +Z
  return g;
}

/** Procedural twin-engine jet in EMA cargo livery. Nose +X, span along Z. Length ≈ 6. */
export function Airliner(props: Omit<ThreeElements["group"], "ref">) {
  const m = getMaterials();
  const geos = useMemo(
    () => ({
      fuselage: fuselageGeometry(),
      wing: wingGeometry(3.2, 1.35, 0.42, 1.05, 0.09),
      stab: wingGeometry(1.15, 0.6, 0.26, 0.45, 0.05),
      fin: (() => {
        const s = new THREE.Shape();
        s.moveTo(0.35, 0);
        s.lineTo(-0.45, 1.25);
        s.lineTo(-0.85, 1.25);
        s.lineTo(-0.95, 0);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
        g.translate(0, 0, -0.03);
        return g;
      })(),
      nacelle: (() => {
        const pts = [0.2, 0.24, 0.25, 0.25, 0.23, 0.18, 0.12].map((r, i, a) => new THREE.Vector2(r, (i / (a.length - 1)) * 1.0 - 0.5));
        const g = new THREE.LatheGeometry(pts, 24);
        g.rotateZ(Math.PI / 2); // inlet at +X
        g.computeVertexNormals();
        return g;
      })(),
    }),
    [],
  );
  const belly = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9dde1", roughness: 0.35, metalness: 0.35 }), []);

  return (
    <group {...props}>
      <mesh geometry={geos.fuselage} material={m.whitePaint} castShadow />
      {/* belly fairing + cheatline */}
      <mesh position={[0.3, -0.2, 0]} scale={[1, 0.45, 0.9]}>
        <sphereGeometry args={[1.25, 24, 12]} />
        <primitive object={belly} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.35, 0.02, s * 0.405]} rotation-y={s * 0.0} material={m.leafPaint}>
            <boxGeometry args={[4.0, 0.07, 0.025]} />
          </mesh>
          <mesh position={[0.35, -0.06, s * 0.4]} material={m.goldPaintClean}>
            <boxGeometry args={[4.0, 0.03, 0.025]} />
          </mesh>
          {/* window row */}
          {Array.from({ length: 22 }, (_, i) => (
            <mesh key={i} position={[1.95 - i * 0.17, 0.16, s * 0.4]} material={m.tintedGlass}>
              <boxGeometry args={[0.07, 0.09, 0.02]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* cockpit windscreen */}
      <mesh position={[2.72, 0.17, 0]} rotation-z={-0.55} material={m.tintedGlass}>
        <boxGeometry args={[0.3, 0.13, 0.52]} />
      </mesh>
      {/* wings with dihedral */}
      {[1, -1].map((s) => (
        <mesh key={s} geometry={geos.wing} position={[0.25, -0.24, s * 0.3]} rotation-x={s * -0.07} scale={[1, 1, s]} material={m.whitePaint} castShadow />
      ))}
      {/* winglets */}
      {[1, -1].map((s) => (
        <mesh key={`wl${s}`} position={[-0.9, 0.0, s * 3.42]} rotation-x={s * -0.3} material={m.leafPaint}>
          <boxGeometry args={[0.42, 0.55, 0.035]} />
        </mesh>
      ))}
      {/* engines */}
      {[1, -1].map((s) => (
        <group key={`e${s}`} position={[0.95, -0.55, s * 1.3]}>
          <mesh geometry={geos.nacelle} material={m.whitePaint} castShadow />
          <mesh position-x={0.49} rotation-z={Math.PI / 2} material={m.darkSteel}>
            <cylinderGeometry args={[0.19, 0.19, 0.02, 24]} />
          </mesh>
          <mesh position-x={0.5} rotation-z={Math.PI / 2} material={m.chrome}>
            <coneGeometry args={[0.06, 0.12, 16]} />
          </mesh>
          <mesh position={[-0.05, 0.27, 0]} material={m.whitePaint}>
            <boxGeometry args={[0.7, 0.18, 0.05]} />
          </mesh>
          <mesh position-x={0.47} rotation-y={Math.PI / 2} material={m.leafPaint}>
            <torusGeometry args={[0.235, 0.025, 8, 28]} />
          </mesh>
        </group>
      ))}
      {/* tail */}
      <mesh geometry={geos.fin} position={[-2.05, 0.4, 0]} material={m.leafPaint} castShadow />
      <mesh position={[-2.55, 1.05, 0]} rotation-z={1.12}>
        <boxGeometry args={[1.0, 0.11, 0.075]} />
        <meshStandardMaterial color={brand.gold} roughness={0.3} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`h${s}`} geometry={geos.stab} position={[-2.35, 0.3, s * 0.1]} scale={[1, 1, s]} material={m.whitePaint} />
      ))}
      {/* nav lights */}
      <mesh position={[-0.75, -0.08, 3.45]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#2ecc71" toneMapped={false} />
      </mesh>
      <mesh position={[-0.75, -0.08, -3.45]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#e74c3c" toneMapped={false} />
      </mesh>
    </group>
  );
}
