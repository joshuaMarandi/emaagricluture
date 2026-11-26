"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getBlobShadowTexture, getTreeTemplate, type TreeKind } from "./treeGeometry";
import { makeFieldMaterial, type FieldUniforms } from "./fieldMaterial";
import { useFoliageTexture, useSurface } from "./assets";
import { getMaterials } from "./models/materials";

export type TreeInstance = { x: number; y?: number; z: number; rot: number; scale: number; tint?: number };

/**
 * Instanced photographic trees (bark texture + leafy-branch cards).
 * - `treadmill`: half-span for the scrolling orchard; returns uniforms via onUniforms.
 * - static trees cast proper leaf-shaped shadows (alpha-tested depth material).
 */
export function InstancedTrees({
  kind,
  items,
  detail = 1,
  treadmill,
  onUniforms,
  castShadow = false,
  sway = 0.0035,
}: {
  kind: TreeKind;
  items: TreeInstance[];
  detail?: number;
  treadmill?: number;
  onUniforms?: (u: FieldUniforms[]) => void;
  castShadow?: boolean;
  sway?: number;
}) {
  const foliage = useFoliageTexture();
  const bark = useSurface("bark", [1, 1]);
  const tpl = useMemo(() => getTreeTemplate(kind, detail), [kind, detail]);
  const woodRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const fruitRef = useRef<THREE.InstancedMesh>(null);
  const shadowRef = useRef<THREE.InstancedMesh>(null);

  const mats = useMemo(() => {
    const half = treadmill ?? 100000;
    const woodMat = new THREE.MeshStandardMaterial({ map: bark.map, normalMap: bark.normalMap, roughness: 0.95, color: "#b8a894" });
    const leafMat = new THREE.MeshStandardMaterial({
      map: foliage,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.78,
      color: kind === "avocado" ? "#d6ecb4" : "#e3ecc2",
    });
    const fruitMat = getMaterials().avocado.clone();
    const shadowMat = new THREE.MeshBasicMaterial({ map: getBlobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 });
    const uniforms = [
      makeFieldMaterial(woodMat, { half }),
      makeFieldMaterial(leafMat, { half, sway }),
      makeFieldMaterial(fruitMat, { half, sway }),
      makeFieldMaterial(shadowMat as unknown as THREE.MeshStandardMaterial, { half }),
    ];
    // leaf-shaped shadows for static trees
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: foliage, alphaTest: 0.42, side: THREE.DoubleSide });
    return { woodMat, leafMat, fruitMat, shadowMat, uniforms, depth };
  }, [bark, foliage, kind, treadmill, sway]);

  useLayoutEffect(() => {
    onUniforms?.(mats.uniforms);
  }, [mats, onUniforms]);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    [woodRef.current, leafRef.current, fruitRef.current, shadowRef.current].forEach((mesh, k) => {
      if (!mesh) return;
      items.forEach((t, i) => {
        o.position.set(t.x, t.y ?? 0, t.z);
        o.rotation.set(0, t.rot, 0);
        o.scale.setScalar(t.scale);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        if (k === 1) mesh.setColorAt(i, c.setHSL(0.24 + (t.tint ?? 0) * 0.05, 0.35, 0.82 + (t.tint ?? 0) * 0.12));
      });
      mesh.count = items.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
    // re-apply whenever the meshes are re-created (new materials / template)
     
  }, [items, mats, tpl]);

  const n = Math.max(1, items.length);
  return (
    <group>
      <instancedMesh ref={woodRef} args={[tpl.wood, mats.woodMat, n]} castShadow={castShadow} receiveShadow frustumCulled={false} />
      <instancedMesh
        ref={leafRef}
        args={[tpl.leaves, mats.leafMat, n]}
        castShadow={castShadow}
        customDepthMaterial={mats.depth}
        frustumCulled={false}
      />
      {tpl.fruit && <instancedMesh ref={fruitRef} args={[tpl.fruit, mats.fruitMat, n]} frustumCulled={false} />}
      <instancedMesh ref={shadowRef} args={[tpl.shadow, mats.shadowMat, n]} frustumCulled={false} renderOrder={1} />
    </group>
  );
}
