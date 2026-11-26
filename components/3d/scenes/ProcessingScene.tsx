"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { getMaterials } from "../models/materials";
import { mulberry32, STAGE_X } from "../utils";
import { useSurface } from "../assets";
import { Truck } from "../models/Truck";
import { getHazardTexture, makeSignTexture } from "../models/shapes";
import { GrassTufts, type Tuft } from "../Grass";
import { stageWeight } from "../story-store";
import { brand } from "@/lib/brand";

const BELT_Y = 1.05;
const LINE_Z = -1.2;

type Seg = { a: THREE.Vector3; b: THREE.Vector3 };
const v = (x: number, y: number, z = LINE_Z) => new THREE.Vector3(x, y, z);

// produce path: hopper → incline → grader;  grader → packer;  cartons: packer → pallets
const PATH_RAW: Seg[] = [{ a: v(-8.6, 1.55), b: v(-4.7, 2.35) }];
const PATH_SORTED: Seg[] = [{ a: v(-1.3, BELT_Y + 0.12), b: v(2.7, BELT_Y + 0.12) }];
const PATH_CARTON: Seg[] = [{ a: v(5.7, BELT_Y + 0.2), b: v(10.6, BELT_Y + 0.2) }];

/**
 * Scene 3 — PROCESSING. A bright, modern pack-house: intake hopper, grading
 * machine, packing machine and carton conveyor, all in motion.
 */
export default function ProcessingScene({ density = 1 }: { density?: number }) {
  const m = getMaterials();
  const t = useRef(0);
  const logo = useTexture("/brand/logo-sm.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  logo.anisotropy = 4;

  const floor = useSurface("concrete", [7, 4]);
  const wall = useSurface("factorywall", [9, 2.2]);
  const roof = useSurface("corrugated", [10, 6]);
  const yard = useSurface("asphalt", [6, 6]);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ map: wall.map, normalMap: wall.normalMap, roughness: 0.5, metalness: 0.45 }), [wall]);
  const roofMat = useMemo(() => new THREE.MeshStandardMaterial({ map: roof.map, normalMap: roof.normalMap, roughness: 0.5, metalness: 0.4, color: "#f4f5f6" }), [roof]);
  const hazard = useMemo(() => {
    const t = getHazardTexture().clone();
    t.repeat.set(1, 6);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
  const bollardMat = useMemo(() => {
    const t = getHazardTexture().clone();
    t.repeat.set(2, 2);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  }, []);
  // far door (z −6.6) is dock 2, the one nearest the camera is dock 1
  const signs = useMemo(() => [makeSignTexture("DOCK 2"), makeSignTexture("DOCK 1")], []);

  // grass around the building and yard (not on floors, asphalt or the approach)
  const grass = useMemo<Tuft[]>(() => {
    const rnd = mulberry32(88);
    const list: Tuft[] = [];
    let guard = 0;
    while (list.length < 1800 * density && guard++ < 20000) {
      const x = -34 + rnd() * 68;
      const z = -16 + rnd() * 30;
      if (x > -15.5 && x < 15.5 && z > -11.5 && z < 7.5) continue; // building
      if (x > 13 && z > -18 && z < 14) continue; // dock, yard
      list.push({ x, z, s: 0.6 + rnd() * 0.7, dry: rnd() < 0.55 });
    }
    return list;
  }, [density]);

  const beltTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 16;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#2c2f2d";
    ctx.fillRect(0, 0, 64, 16);
    ctx.fillStyle = "#3d413e";
    for (let i = 0; i < 64; i += 8) ctx.fillRect(i, 0, 3, 16);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useFrame((_, dt) => {
    if (stageWeight(2) <= 0) return;
    t.current += dt;
    beltTex.offset.x = -t.current * 0.9;
  });

  return (
    <group position={[STAGE_X[2], 0, 0]}>
      {/* building shell */}
      <mesh position={[0, 0.05, -2]} receiveShadow>
        <boxGeometry args={[28, 0.12, 17]} />
        <meshStandardMaterial map={floor.map} roughness={0.32} metalness={0.05} envMapIntensity={0.9} color="#e9e7e1" />
      </mesh>
      {/* safety walkway lines */}
      {[1.2, -3.6].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.115, z]}>
          <planeGeometry args={[24, 0.08]} />
          <meshStandardMaterial color={brand.gold} roughness={0.5} />
        </mesh>
      ))}
      {/* back wall with window band + brand stripe */}
      <mesh position={[0, 3.3, -10.4]} receiveShadow>
        <boxGeometry args={[28, 6.6, 0.3]} />
        <meshStandardMaterial color="#e3ead6" roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.65, -10.22]}>
        <boxGeometry args={[25, 1.5, 0.05]} />
        <meshStandardMaterial color="#d9ecf2" emissive="#eaf6fa" emissiveIntensity={0.85} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.6, -10.22]} material={m.leafPaint}>
        <boxGeometry args={[28, 0.5, 0.05]} />
      </mesh>
      {/* logo panel */}
      <group position={[0, 2.55, -10.2]}>
        <RoundedBox args={[4.6, 2.35, 0.08]} radius={0.12} material={m.whitePaint} />
        <mesh position-z={0.05}>
          <planeGeometry args={[4.2, 2.05]} />
          <meshStandardMaterial map={logo} transparent roughness={0.4} emissive="#ffffff" emissiveMap={logo} emissiveIntensity={0.15} />
        </mesh>
      </group>
      {/* side walls — green corrugated cladding; right wall has two loading doors */}
      <mesh position={[-14, 3.3, -2.1]} castShadow receiveShadow material={wallMat}>
        <boxGeometry args={[0.3, 6.6, 16.8]} />
      </mesh>
      {/* right-wall segments around the two dock doors (z -8.3…-4.9 and -1.4…2.0) */}
      {[
        [-9.4, 2.2],
        [-3.15, 3.5],
        [4.15, 4.3],
      ].map(([z, len]) => (
        <mesh key={z} position={[14, 3.3, z]} castShadow receiveShadow material={wallMat}>
          <boxGeometry args={[0.3, 6.6, len]} />
        </mesh>
      ))}
      {/* door headers above the two openings */}
      {[-6.6, 0.3].map((z) => (
        <group key={z}>
          <mesh position={[14, 4.85, z]} material={wallMat}>
            <boxGeometry args={[0.3, 3.5, 3.4]} />
          </mesh>
          {/* half-raised roller shutter */}
          <mesh position={[14.02, 2.85, z]} material={m.steel}>
            <boxGeometry args={[0.08, 0.5, 3.3]} />
          </mesh>
        </group>
      ))}
      {/* roof — corrugated metal */}
      <mesh position={[0, 6.75, -2]} castShadow material={roofMat}>
        <boxGeometry args={[28.6, 0.3, 17.4]} />
      </mesh>
      {[-7, 0, 7].map((x) => (
        <mesh key={x} position={[x, 6.58, -2]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[4.5, 13]} />
          <meshStandardMaterial color="#ffffff" emissive="#fffdf4" emissiveIntensity={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* front columns + fascia */}
      {[-13.6, -4.6, 4.6, 13.6].map((x) => (
        <mesh key={x} position={[x, 3.35, 6.2]} castShadow material={m.steel}>
          <boxGeometry args={[0.32, 6.6, 0.32]} />
        </mesh>
      ))}
      <mesh position={[0, 6.35, 6.3]} material={m.leafPaint}>
        <boxGeometry args={[28.6, 0.5, 0.2]} />
      </mesh>
      <pointLight position={[-5, 5.5, -2]} intensity={9} distance={16} color="#fff6e6" />
      <pointLight position={[6, 5.5, -2]} intensity={9} distance={16} color="#fff6e6" />

      {/* 1. intake hopper */}
      <group position={[-9.6, 0, LINE_Z]}>
        {[
          [-0.9, -0.9],
          [0.9, -0.9],
          [-0.9, 0.9],
          [0.9, 0.9],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 1.1, z]} material={m.steel} castShadow>
            <boxGeometry args={[0.12, 2.2, 0.12]} />
          </mesh>
        ))}
        <mesh position={[0, 2.75, 0]} rotation-y={Math.PI / 4} material={m.steel} castShadow>
          <cylinderGeometry args={[1.75, 0.45, 1.7, 4, 1, true]} />
        </mesh>
        <Produce count={Math.round(70 * density)} />
      </group>
      <Conveyor from={[-8.9, 1.35]} to={[-4.6, 2.15]} beltTex={beltTex} />

      {/* 2. grading / sorting machine */}
      <group position={[-3, 0, LINE_Z]}>
        <RoundedBox args={[3.4, 2.6, 2.2]} radius={0.1} position={[0, 1.6, 0]} material={m.darkSteel} castShadow receiveShadow />
        <RoundedBox args={[3.42, 0.5, 2.22]} radius={0.08} position={[0, 2.75, 0]} material={m.leafPaint} />
        <mesh position={[0.2, 1.7, 1.12]}>
          <planeGeometry args={[2.2, 0.8]} />
          <meshPhysicalMaterial color="#9fb9c0" roughness={0.05} transmission={0} transparent opacity={0.55} clearcoat={1} />
        </mesh>
        {/* control screen */}
        <group position={[1.85, 1.6, 0.6]} rotation-y={-0.5}>
          <mesh material={m.charcoal}>
            <boxGeometry args={[0.1, 0.9, 0.7]} />
          </mesh>
          <mesh position-x={0.06} rotation-y={Math.PI / 2}>
            <planeGeometry args={[0.6, 0.38]} />
            <meshStandardMaterial color="#123" emissive={brand.leaf} emissiveIntensity={1.3} />
          </mesh>
        </group>
        {/* status light */}
        <mesh position={[-1.4, 3.15, 0.8]}>
          <cylinderGeometry args={[0.06, 0.06, 0.24, 10]} />
          <meshStandardMaterial color={brand.leaf} emissive={brand.leaf} emissiveIntensity={2.5} />
        </mesh>
      </group>
      <Conveyor from={[-1.4, BELT_Y]} to={[2.8, BELT_Y]} beltTex={beltTex} />

      {/* 3. packing machine */}
      <group position={[4.2, 0, LINE_Z]}>
        <RoundedBox args={[2.6, 3.4, 2.3]} radius={0.12} position={[0, 1.9, 0]} material={m.whitePaint} castShadow receiveShadow />
        <RoundedBox args={[2.62, 0.35, 2.32]} radius={0.08} position={[0, 3.45, 0]} material={m.leafPaint} />
        <mesh position={[0, 1.95, 1.16]}>
          <planeGeometry args={[1.6, 1.1]} />
          <meshPhysicalMaterial color="#b8cdd3" roughness={0.05} transparent opacity={0.5} clearcoat={1} />
        </mesh>
        <mesh position={[0, 4.15, 0]} material={m.steel}>
          <cylinderGeometry args={[0.6, 0.35, 1.0, 20]} />
        </mesh>
        <mesh position={[1.1, 2.9, 1.16]}>
          <circleGeometry args={[0.09, 16]} />
          <meshStandardMaterial color={brand.gold} emissive={brand.gold} emissiveIntensity={1.4} />
        </mesh>
      </group>
      <Conveyor from={[5.6, BELT_Y]} to={[11, BELT_Y]} beltTex={beltTex} />

      <MovingItems kind="raw" path={PATH_RAW} count={Math.round(9 * Math.max(density, 0.6))} speed={0.16} />
      <MovingItems kind="sorted" path={PATH_SORTED} count={Math.round(10 * Math.max(density, 0.6))} speed={0.14} />
      <MovingItems kind="carton" path={PATH_CARTON} count={6} speed={0.11} />

      {/* 4. pallets of finished goods + forklift */}
      <PalletStack position={[11.2, 0.1, -3.6]} />
      <PalletStack position={[11.2, 0.1, -8.6]} layers={3} />
      <PalletStack position={[8.6, 0.1, -8.6]} layers={2} />

      {/* ── outside: loading dock, yard and trucks collecting finished goods ── */}
      <mesh rotation-x={-Math.PI / 2} position={[27, 0.03, -2]} receiveShadow>
        <planeGeometry args={[26, 30]} />
        <meshStandardMaterial map={yard.map} roughness={0.9} color="#cfcfcf" />
      </mesh>
      {/* bay markings */}
      {[-9.2, -3.8, 2.9].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[21, 0.045, z]}>
          <planeGeometry args={[11, 0.12]} />
          <meshStandardMaterial color="#f4f4f0" roughness={0.6} />
        </mesh>
      ))}
      {/* dock apron + leveller ramps */}
      <mesh position={[15.1, 0.55, -3.1]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 1.0, 13]} />
        <meshStandardMaterial map={floor.map} color="#d8d6d0" roughness={0.6} />
      </mesh>
      {[-6.6, 0.3].map((z) => (
        <mesh key={z} position={[15.1, 1.07, z]} material={m.darkSteel}>
          <boxGeometry args={[2.0, 0.06, 2.4]} />
        </mesh>
      ))}
      {/* dock bumpers */}
      {[-6.6, 0.3].flatMap((z) => [-1.3, 1.3].map((dz) => (
        <mesh key={`${z}${dz}`} position={[16.15, 0.8, z + dz]} material={m.chassis}>
          <boxGeometry args={[0.15, 0.4, 0.25]} />
        </mesh>
      )))}
      <Truck position={[20.05, 0, -6.6]} />
      <Truck position={[20.05, 0, 0.3]} doorsOpen />
      <DockForklift />

      {/* ── exterior detail ── */}
      {/* roof edge trim (green fascia) + gutter along the dock side */}
      <mesh position={[14.32, 6.62, -2]} material={m.leafDarkPaint}>
        <boxGeometry args={[0.08, 0.42, 17.4]} />
      </mesh>
      <mesh position={[0, 6.62, -10.72]} material={m.leafDarkPaint}>
        <boxGeometry args={[28.6, 0.42, 0.08]} />
      </mesh>
      <mesh position={[14.5, 6.42, -2]} rotation-x={Math.PI / 2} material={m.steel}>
        <cylinderGeometry args={[0.13, 0.13, 17.4, 12, 1, true, Math.PI / 2, Math.PI]} />
      </mesh>
      {[-10.5, -3.15, 6.2].map((z) => (
        <group key={`dp${z}`}>
          <mesh position={[14.42, 3.2, z]} material={m.steel} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 6.4, 10]} />
          </mesh>
          <mesh position={[14.5, 0.12, z]} rotation-z={Math.PI / 2} material={m.steel}>
            <cylinderGeometry args={[0.06, 0.06, 0.25, 10]} />
          </mesh>
        </group>
      ))}
      {/* dock canopies, lamps, hazard-striped jambs, signs, bollards */}
      {[-6.6, 0.3].map((z, i) => (
        <group key={`dock${z}`}>
          <mesh position={[15.0, 4.95, z]} rotation-z={-0.12} material={roofMat} castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.08, 4.2]} />
          </mesh>
          {[-1.9, 1.9].map((dz) => (
            <mesh key={dz} position={[14.9, 4.6, z + dz]} rotation-z={0.7} material={m.darkSteel}>
              <boxGeometry args={[1.2, 0.06, 0.06]} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={`jamb${s}`} position={[14.16, 2.08, z + s * 1.82]} rotation-y={Math.PI / 2} material={hazard}>
              <planeGeometry args={[0.26, 2.05]} />
            </mesh>
          ))}
          <mesh position={[14.17, 3.42, z]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[1.4, 0.55]} />
            <meshStandardMaterial map={signs[i]} roughness={0.5} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          {/* swing-arm dock lamp */}
          <group position={[14.2, 3.0, z - 2.15]}>
            <mesh position={[0.35, 0, 0]} rotation-z={Math.PI / 2} material={m.darkSteel}>
              <cylinderGeometry args={[0.025, 0.025, 0.7, 8]} />
            </mesh>
            <mesh position={[0.72, -0.06, 0]} rotation-z={-0.6} material={m.charcoal}>
              <coneGeometry args={[0.13, 0.22, 16, 1, true]} />
            </mesh>
            <mesh position={[0.76, -0.12, 0]} material={m.headlight}>
              <sphereGeometry args={[0.06, 12, 8]} />
            </mesh>
          </group>
          {[-1, 1].map((s) => (
            <mesh key={`bol${s}`} position={[16.6, 0.6, z + s * 2.1]} material={bollardMat} castShadow>
              <cylinderGeometry args={[0.11, 0.11, 1.2, 16]} />
            </mesh>
          ))}
        </group>
      ))}
      <GrassTufts items={grass} treadmill={1e4} sway={0.25} />
    </group>
  );
}

function Conveyor({
  from,
  to,
  beltTex,
}: {
  from: [number, number];
  to: [number, number];
  beltTex: THREE.Texture;
}) {
  const m = getMaterials();
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const mid: [number, number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, LINE_Z];
  const legs = Math.max(2, Math.round(len / 1.6));
  return (
    <group>
      <group position={mid} rotation-z={angle}>
        <mesh receiveShadow>
          <boxGeometry args={[len, 0.07, 0.8]} />
          <meshStandardMaterial map={beltTex} roughness={0.75} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.04, s * 0.44]} material={m.steel} castShadow>
            <boxGeometry args={[len + 0.1, 0.2, 0.06]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`r${s}`} position={[(s * len) / 2, -0.02, 0]} rotation-x={Math.PI / 2} material={m.darkSteel}>
            <cylinderGeometry args={[0.08, 0.08, 0.84, 12]} />
          </mesh>
        ))}
      </group>
      {Array.from({ length: legs }, (_, i) => {
        const tt = (i + 0.5) / legs;
        const x = from[0] + dx * tt;
        const y = from[1] + dy * tt;
        return [-1, 1].map((s) => (
          <mesh key={`${i}${s}`} position={[x, y / 2, LINE_Z + s * 0.36]} material={m.steel}>
            <boxGeometry args={[0.07, y, 0.07]} />
          </mesh>
        ));
      })}
    </group>
  );
}

function Produce({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(0.16, 10, 8).scale(1, 1.3, 1), []);
  useLayoutEffect(() => {
    const rnd = mulberry32(5);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 1.05;
      o.position.set(Math.cos(a) * r, 3.35 + rnd() * 0.35, Math.sin(a) * r);
      o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(i, c.set("#3f6a22").offsetHSL(0, 0, (rnd() - 0.5) * 0.1));
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} castShadow>
      <meshPhysicalMaterial roughness={0.45} clearcoat={0.4} />
    </instancedMesh>
  );
}

function MovingItems({
  kind,
  path,
  count,
  speed,
}: {
  kind: "raw" | "sorted" | "carton";
  path: Seg[];
  count: number;
  speed: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = getMaterials();
  const geo = useMemo(() => {
    if (kind === "carton") return new THREE.BoxGeometry(0.62, 0.42, 0.5);
    return new THREE.SphereGeometry(0.15, 12, 10).scale(1, 1.28, 1).rotateZ(Math.PI / 2);
  }, [kind]);
  const mat = useMemo(() => {
    if (kind === "carton") return m.kraft;
    return new THREE.MeshPhysicalMaterial({ color: kind === "raw" ? "#3a6420" : "#4f7d27", roughness: 0.4, clearcoat: 0.5 });
  }, [kind, m.kraft]);
  const tape = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const seg = path[0];
  const angle = Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x);

  useFrame((state) => {
    if (stageWeight(2) <= 0) return;
    const t = state.clock.elapsedTime * speed;
    for (let i = 0; i < count; i++) {
      const u = (t + i / count) % 1;
      p.lerpVectors(seg.a, seg.b, u);
      const fade = Math.min(1, u * 10, (1 - u) * 10);
      o.position.copy(p);
      o.rotation.set(0, 0, angle);
      if (kind !== "carton") o.rotation.x = u * 8;
      o.scale.setScalar(fade);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      if (tape.current) {
        o.position.y += 0.215;
        o.rotation.set(0, 0, 0);
        o.updateMatrix();
        tape.current.setMatrixAt(i, o.matrix);
      }
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    if (tape.current) tape.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={ref} args={[geo, mat, count]} castShadow frustumCulled={false} />
      {kind === "carton" && (
        <instancedMesh ref={tape} args={[undefined, m.leafPaint, count]} frustumCulled={false}>
          <boxGeometry args={[0.64, 0.01, 0.16]} />
        </instancedMesh>
      )}
    </group>
  );
}

function PalletStack({ position, layers = 4 }: { position: [number, number, number]; layers?: number }) {
  const m = getMaterials();
  return (
    <group position={position}>
      <mesh position-y={0.08} material={m.wood} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.16, 1.6]} />
      </mesh>
      {Array.from({ length: layers }, (_, l) =>
        [0, 1, 2].map((ix) =>
          [0, 1].map((iz) => (
            <group key={`${l}${ix}${iz}`} position={[-0.66 + ix * 0.66, 0.39 + l * 0.44, -0.38 + iz * 0.76]}>
              <mesh material={m.kraft} castShadow receiveShadow>
                <boxGeometry args={[0.62, 0.42, 0.72]} />
              </mesh>
              <mesh position-z={0.362} material={m.leafPaint}>
                <planeGeometry args={[0.4, 0.14]} />
              </mesh>
            </group>
          )),
        ),
      )}
    </group>
  );
}

/** Forklift shuttling a pallet of cartons from the hall into the open truck. */
function DockForklift() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current || stageWeight(2) <= 0) return;
    const t = (state.clock.elapsedTime * 0.12) % 1;
    // out (loaded) → in (empty) → out …
    const p = t < 0.5 ? t * 2 : 2 - t * 2;
    const e = p * p * (3 - 2 * p);
    const x = 10.2 + e * 7.0;
    ref.current.position.set(x, 0.1 + THREE.MathUtils.smoothstep(x, 13.6, 14.6) * 1.0, 0.3);
    ref.current.rotation.y = 0;
    const pallet = ref.current.getObjectByName("pallet");
    if (pallet) pallet.visible = t < 0.5;
  });
  return (
    <group ref={ref}>
      <Forklift />
      <group name="pallet" position={[1.55, 0.18, 0]}>
        <PalletStack position={[0, 0, 0]} layers={2} />
      </group>
    </group>
  );
}

function Forklift(props: { position?: [number, number, number]; "rotation-y"?: number }) {
  const m = getMaterials();
  return (
    <group {...props}>
      <RoundedBox args={[1.8, 0.9, 1.1]} radius={0.12} position={[0, 0.75, 0]} material={m.goldPaint} castShadow />
      <RoundedBox args={[0.7, 0.5, 1.0]} radius={0.1} position={[-0.6, 1.4, 0]} material={m.charcoal} />
      {[
        [-0.25, 0.5],
        [-0.25, -0.5],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.75, z]} material={m.charcoal}>
          <boxGeometry args={[0.06, 1.4, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0.15, 2.45, 0]} material={m.charcoal}>
        <boxGeometry args={[0.9, 0.06, 1.1]} />
      </mesh>
      {/* mast + forks */}
      <mesh position={[1.0, 1.4, 0]} material={m.darkSteel} castShadow>
        <boxGeometry args={[0.12, 2.6, 0.8]} />
      </mesh>
      {[-0.25, 0.25].map((z) => (
        <mesh key={z} position={[1.5, 0.3, z]} material={m.darkSteel}>
          <boxGeometry args={[1.0, 0.05, 0.12]} />
        </mesh>
      ))}
      {[
        [0.55, 0.55],
        [0.55, -0.55],
        [-0.6, 0.55],
        [-0.6, -0.55],
      ].map(([x, z], i) => (
        <mesh key={`w${i}`} position={[x, 0.3, z]} rotation-x={Math.PI / 2} material={m.rubber}>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 20]} />
        </mesh>
      ))}
    </group>
  );
}
