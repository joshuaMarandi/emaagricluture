"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getNoiseTexture, mulberry32, STAGE_X } from "../utils";

/**
 * The shared world the story travels through: savanna ground, a distant
 * mountain range (a nod to the Uluguru Mountains above Morogoro) and acacias.
 */
export function Landscape({ density = 1 }: { density?: number }) {
  const groundTex = useMemo(() => {
    const t = getNoiseTexture("savanna", [168, 168, 108], 26, 6).clone();
    t.repeat.set(40, 24);
    t.needsUpdate = true;
    return t;
  }, []);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[80, -0.01, -20]} receiveShadow>
        <planeGeometry args={[420, 220]} />
        <meshStandardMaterial map={groundTex} roughness={0.95} />
      </mesh>
      <Mountains />
      <Acacias count={Math.round(70 * density)} />
    </group>
  );
}

function Mountains() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 34;
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);
  useLayoutEffect(() => {
    const rnd = mulberry32(7);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const x = -70 + (i / count) * 300 + rnd() * 6;
      const far = rnd() > 0.5;
      o.position.set(x, -2, far ? -120 - rnd() * 20 : -85 - rnd() * 10);
      const w = 14 + rnd() * 18;
      o.scale.set(w, (far ? 16 : 9) + rnd() * 10, w * (0.6 + rnd() * 0.4));
      o.rotation.y = rnd() * Math.PI;
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
      ref.current!.setColorAt(i, c.set(far ? "#8fa79a" : "#7f9d64").offsetHSL(0, 0, (rnd() - 0.5) * 0.06));
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]}>
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  );
}

function Acacias({ count }: { count: number }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.12, 0.22, 1, 6).translate(0, 0.5, 0), []);
  const crownGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);

  useLayoutEffect(() => {
    const rnd = mulberry32(42);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 20) {
      const x = -50 + rnd() * 260;
      const z = -70 + rnd() * 52; // behind the action
      // keep the stage foregrounds clear
      if (STAGE_X.some((sx) => Math.abs(x - sx) < 20 && z > -26)) continue;
      const h = 2.2 + rnd() * 2.2;
      o.position.set(x, 0, z);
      o.scale.set(1, h, 1);
      o.rotation.set(0, rnd() * Math.PI, (rnd() - 0.5) * 0.2);
      o.updateMatrix();
      trunks.current!.setMatrixAt(placed, o.matrix);
      // flat umbrella crown
      const w = 2 + rnd() * 2.2;
      o.position.set(x, h + 0.15, z);
      o.scale.set(w, 0.45 + rnd() * 0.3, w * (0.75 + rnd() * 0.3));
      o.rotation.set(0, rnd() * Math.PI, 0);
      o.updateMatrix();
      crowns.current!.setMatrixAt(placed, o.matrix);
      crowns.current!.setColorAt(placed, c.set("#5f7f2f").offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08));
      placed++;
    }
    trunks.current!.count = placed;
    crowns.current!.count = placed;
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
    if (crowns.current!.instanceColor) crowns.current!.instanceColor.needsUpdate = true;
  }, [count]);

  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeo, undefined, count]} castShadow>
        <meshStandardMaterial color="#5b4330" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[crownGeo, undefined, count]} castShadow>
        <meshStandardMaterial roughness={0.85} flatShading />
      </instancedMesh>
    </group>
  );
}
