"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Tractor } from "../models/Tractor";
import { Airliner } from "../models/Airliner";
import { getMaterials } from "../models/materials";
import { STAGE_X } from "../utils";
import { stageWeight } from "../story-store";
import { brand } from "@/lib/brand";

const HUBS = [
  { key: "farm", label: "Farm", pos: new THREE.Vector3(-3.9, 3.1, 0.6) },
  { key: "process", label: "Processing", pos: new THREE.Vector3(-1.4, 6.5, -1.4) },
  { key: "export", label: "Export Hub", pos: new THREE.Vector3(2.1, 6.3, -1.2) },
  { key: "partners", label: "Markets & Partners", pos: new THREE.Vector3(4.0, 2.9, 0.8) },
] as const;
const CORE = new THREE.Vector3(0, 4.2, 0);

function linkCurve(a: THREE.Vector3, b: THREE.Vector3, bend = 1.1) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.y += bend * 0.4;
  mid.z += bend;
  return new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
}

/**
 * Scene 5 — PARTNERSHIPS. Farm, processing, export and markets are glossy hubs,
 * linked to a central "handshake" of interlocking rings; light pulses travel
 * the links and partner nodes orbit the whole network.
 */
export default function PartnerScene({ density = 1 }: { density?: number }) {
  const m = getMaterials();
  const rings = useRef<THREE.Group>(null);
  const pulses = useRef<THREE.InstancedMesh>(null);
  const orbit = useRef<THREE.Group>(null);
  const hubRefs = useRef<THREE.Group[]>([]);

  const links = useMemo(() => {
    const list: THREE.QuadraticBezierCurve3[] = [];
    HUBS.forEach((h) => list.push(linkCurve(h.pos, CORE, 0.6)));
    for (let i = 0; i < HUBS.length - 1; i++) list.push(linkCurve(HUBS[i].pos, HUBS[i + 1].pos, 1.4));
    return list;
  }, []);

  const tubeGeos = useMemo(() => links.map((c) => new THREE.TubeGeometry(c, 48, 0.035, 8, false)), [links]);
  const linkMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: brand.leafLight,
        emissive: brand.leaf,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        transparent: true,
        opacity: 0.75,
        clearcoat: 1,
      }),
    [],
  );

  const pulsePerLink = 3;
  const pulseCount = links.length * pulsePerLink;
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), p: new THREE.Vector3() }), []);

  const partnerCount = Math.round(16 * Math.max(density, 0.6));
  const partnerNodes = useMemo(
    () =>
      Array.from({ length: partnerCount }, (_, i) => {
        const a = (i / partnerCount) * Math.PI * 2;
        return {
          a,
          r: 8.2 + (i % 3) * 0.5,
          y: 4.2 + Math.sin(i * 1.7) * 2.2,
          color: [brand.leaf, brand.gold, "#ffffff", brand.leafLight][i % 4],
          s: 0.16 + (i % 4) * 0.04,
        };
      }),
    [partnerCount],
  );

  useLayoutEffect(() => {
    const c = new THREE.Color();
    for (let i = 0; i < pulseCount; i++) {
      pulses.current!.setColorAt(i, c.set(i % 2 ? brand.gold : "#ffffff"));
    }
    if (pulses.current!.instanceColor) pulses.current!.instanceColor.needsUpdate = true;
  }, [pulseCount]);

  useFrame((state) => {
    if (stageWeight(4) <= 0) return;
    const t = state.clock.elapsedTime;
    if (rings.current) {
      rings.current.children[0].rotation.set(t * 0.4, t * 0.25, 0);
      rings.current.children[1].rotation.set(-t * 0.3, 0, t * 0.35 + Math.PI / 2);
    }
    hubRefs.current.forEach((h, i) => h && (h.position.y = HUBS[i].pos.y + Math.sin(t * 0.9 + i * 1.3) * 0.12));
    let k = 0;
    links.forEach((curve, li) => {
      for (let j = 0; j < pulsePerLink; j++) {
        const dir = li < HUBS.length ? 1 : -1;
        let u = (t * 0.22 + j / pulsePerLink + li * 0.13) % 1;
        if (dir < 0) u = 1 - u;
        curve.getPoint(u, tmp.p);
        tmp.o.position.copy(tmp.p);
        tmp.o.scale.setScalar(Math.sin(Math.PI * u) * 1.0 + 0.2);
        tmp.o.updateMatrix();
        pulses.current!.setMatrixAt(k++, tmp.o.matrix);
      }
    });
    pulses.current!.instanceMatrix.needsUpdate = true;
    if (orbit.current) orbit.current.rotation.y = t * 0.06;
  });

  return (
    <group position={[STAGE_X[4], 0, 0]}>
      {/* glossy stage disc */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 0]} receiveShadow>
        <circleGeometry args={[11, 72]} />
        <meshPhysicalMaterial color="#f7f8f2" roughness={0.18} clearcoat={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]}>
        <ringGeometry args={[10.6, 11, 72]} />
        <meshStandardMaterial color={brand.leaf} />
      </mesh>

      {/* central partnership symbol: two interlocking rings around a glass core */}
      <group position={CORE}>
        <group ref={rings}>
          <mesh material={m.goldPaint} castShadow>
            <torusGeometry args={[1.05, 0.12, 24, 72]} />
          </mesh>
          <mesh material={m.leafPaint} castShadow>
            <torusGeometry args={[1.05, 0.12, 24, 72]} />
          </mesh>
        </group>
        <mesh>
          <sphereGeometry args={[0.5, 32, 32]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.05} transmission={0.6} thickness={0.8} clearcoat={1} emissive={brand.leaf} emissiveIntensity={0.25} />
        </mesh>
      </group>

      {/* hubs */}
      {HUBS.map((h, i) => (
        <group
          key={h.key}
          ref={(el) => {
            if (el) hubRefs.current[i] = el;
          }}
          position={h.pos}
        >
          <mesh castShadow>
            <sphereGeometry args={[0.78, 40, 40]} />
            <meshPhysicalMaterial
              color="#ffffff"
              roughness={0.06}
              transparent
              opacity={0.42}
              clearcoat={1}
              envMapIntensity={1.4}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation-x={Math.PI / 2} position-y={-0.55}>
            <torusGeometry args={[0.62, 0.03, 8, 48]} />
            <meshStandardMaterial color={i % 2 ? brand.gold : brand.leaf} emissive={i % 2 ? brand.gold : brand.leaf} emissiveIntensity={0.6} />
          </mesh>
          <HubIcon kind={h.key} />
          <Html center position={[0, -1.15, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
            <span className="whitespace-nowrap rounded-full border border-white/70 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-deep shadow-sm backdrop-blur">
              {h.label}
            </span>
          </Html>
        </group>
      ))}

      {tubeGeos.map((g, i) => (
        <mesh key={i} geometry={g} material={linkMat} />
      ))}
      <instancedMesh ref={pulses} args={[undefined, undefined, pulseCount]} frustumCulled={false}>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* orbiting partner nodes */}
      <group ref={orbit} position={[0, 0, -1]}>
        {partnerNodes.map((n, i) => (
          <mesh key={i} position={[Math.cos(n.a) * n.r, n.y, Math.sin(n.a) * n.r * 0.55]}>
            <sphereGeometry args={[n.s, 20, 20]} />
            <meshPhysicalMaterial color={n.color} roughness={0.2} clearcoat={1} emissive={n.color} emissiveIntensity={0.15} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function HubIcon({ kind }: { kind: (typeof HUBS)[number]["key"] }) {
  const m = getMaterials();
  const zero = () => 0;
  switch (kind) {
    case "farm":
      return <Tractor getDistance={zero} withCultivator={false} scale={0.22} position={[-0.05, -0.38, 0]} rotation-y={0.6} />;
    case "process":
      return (
        <group scale={0.36} position-y={-0.38} rotation-y={0.5}>
          <RoundedBox args={[2.2, 1.2, 1.4]} radius={0.08} position-y={0.6} material={m.whitePaint} />
          <mesh position={[0, 1.4, 0]} rotation-x={-Math.PI / 2} scale={[1, 1, 0.35]} material={m.leafPaint}>
            <cylinderGeometry args={[1.35, 1.35, 1.5, 3]} />
          </mesh>
          <mesh position={[0.75, 1.7, -0.3]} material={m.steel}>
            <cylinderGeometry args={[0.14, 0.16, 1.2, 12]} />
          </mesh>
          <mesh position={[0, 0.45, 0.71]} material={m.leafDarkPaint}>
            <boxGeometry args={[0.6, 0.8, 0.02]} />
          </mesh>
        </group>
      );
    case "export":
      return <Airliner scale={0.17} rotation={[0.2, 0.7, 0.15]} />;
    case "partners":
      return (
        <group position-y={-0.2}>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            const col = [brand.leaf, brand.gold, brand.forest][i];
            return (
              <group key={i} position={[Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26]}>
                <mesh position-y={0.33}>
                  <sphereGeometry args={[0.1, 16, 16]} />
                  <meshPhysicalMaterial color={col} clearcoat={1} roughness={0.25} />
                </mesh>
                <mesh position-y={0.1}>
                  <capsuleGeometry args={[0.1, 0.16, 6, 12]} />
                  <meshPhysicalMaterial color={col} clearcoat={1} roughness={0.25} />
                </mesh>
              </group>
            );
          })}
        </group>
      );
  }
}
