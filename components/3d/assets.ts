"use client";

import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { useStoryUI } from "./story-store";

/**
 * Real-world CC0 surfaces (Poly Haven) — see CREDITS.md. Diffuse maps come in
 * 1024 (desktop) and 512 (phones); normal maps are 512 everywhere.
 */
export type SurfaceName = "furrows" | "laterite" | "grass" | "bark" | "concrete" | "corrugated" | "factorywall" | "asphalt";
const HAS_NORMAL: Record<SurfaceName, boolean> = {
  furrows: true,
  laterite: true,
  grass: true,
  bark: true,
  concrete: false,
  corrugated: true,
  factorywall: true,
  asphalt: false,
};

export function useTexSize() {
  const tier = useStoryUI((s) => s.tier);
  return tier === "high" ? 1024 : 512;
}

/**
 * Loads a surface's maps and returns clones configured for tiling. Each call
 * gets its own clones so repeat/offset can differ per mesh.
 */
export function useSurface(name: SurfaceName, repeat: [number, number] = [1, 1], opts: { anisotropy?: number } = {}) {
  const size = useTexSize();
  // stable URL list → drei returns the cached textures (an inline object would re-create them every render)
  const urls = useMemo(
    () => (HAS_NORMAL[name] ? [`/textures/${name}-diff-${size}.webp`, `/textures/${name}-nor-512.webp`] : [`/textures/${name}-diff-${size}.webp`]),
    [name, size],
  );
  const textures = useTexture(urls) as THREE.Texture[];
  const baseMap = textures[0];
  const baseNormal = textures[1];
  return useMemo(() => {
    const loaded = { map: baseMap, normalMap: baseNormal };
    const out: { map: THREE.Texture; normalMap?: THREE.Texture } = { map: loaded.map.clone() };
    out.map.colorSpace = THREE.SRGBColorSpace;
    if (loaded.normalMap) {
      out.normalMap = loaded.normalMap.clone();
      out.normalMap.colorSpace = THREE.NoColorSpace;
    }
    for (const t of Object.values(out)) {
      if (!t) continue;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
      t.anisotropy = opts.anisotropy ?? 8;
      t.needsUpdate = true;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseMap, baseNormal, repeat[0], repeat[1]]);
}

/** Foliage atlas (2×2): cells 0-2 leafy branches, cell 3 seedling. Transparent WebP. */
export function useFoliageTexture() {
  const size = useTexSize();
  const t = useTexture(`/textures/foliage-${size}.webp`);
  return useMemo(() => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }, [t]);
}

/**
 * Breaks up visible texture repetition on big surfaces: samples the map at two
 * scales/rotations and blends them with low-frequency noise.
 */
export function antiTile(material: THREE.MeshStandardMaterial, strength = 0.5) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
float atHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float atNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(atHash(i),atHash(i+vec2(1,0)),f.x), mix(atHash(i+vec2(0,1)),atHash(i+vec2(1,1)),f.x), f.y); }`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
#ifdef USE_MAP
  vec2 atUv = vMapUv;
  vec4 atA = texture2D(map, atUv);
  vec2 atUv2 = mat2(0.8, -0.6, 0.6, 0.8) * atUv * 0.37 + 0.31;
  vec4 atB = texture2D(map, atUv2);
  float atN = atNoise(atUv * 0.15);
  vec4 sampledDiffuseColor = mix(atA, atB, smoothstep(0.25, 0.75, atN) * ${strength.toFixed(2)});
  sampledDiffuseColor.rgb *= mix(0.86, 1.1, atNoise(atUv * 0.05 + 7.0));
  diffuseColor *= sampledDiffuseColor;
#endif`,
      );
  };
  material.customProgramCacheKey = () => `antitile-${strength}`;
  return material;
}

/**
 * Mud / grime on machinery: blends toward a soil colour on lower parts (object
 * space Y) with noise, and roughens those areas. Cheap realism for vehicles.
 */
export function addGrime(
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  opts: { height: number; color?: string; amount?: number; /** 0-1 dusting over the whole surface */ dust?: number },
) {
  const color = new THREE.Color(opts.color ?? "#6b4a2f");
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uGrimeColor = { value: color };
    shader.uniforms.uGrimeHeight = { value: opts.height };
    shader.uniforms.uGrimeAmount = { value: opts.amount ?? 0.75 };
    shader.uniforms.uDust = { value: opts.dust ?? 0 };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGrimePos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGrimePos = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
varying vec3 vGrimePos;
uniform vec3 uGrimeColor; uniform float uGrimeHeight; uniform float uGrimeAmount; uniform float uDust;
float gHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
float gNoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  float n000=gHash(i), n100=gHash(i+vec3(1,0,0)), n010=gHash(i+vec3(0,1,0)), n110=gHash(i+vec3(1,1,0));
  float n001=gHash(i+vec3(0,0,1)), n101=gHash(i+vec3(1,0,1)), n011=gHash(i+vec3(0,1,1)), n111=gHash(i+vec3(1,1,1));
  return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y), mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y), f.z); }
float grimeMask(){
  float n = gNoise(vGrimePos * 6.0) * 0.6 + gNoise(vGrimePos * 19.0) * 0.4;
  float h = smoothstep(uGrimeHeight, uGrimeHeight * 0.25, vGrimePos.y + (n - 0.5) * 0.5);
  return clamp(h * uGrimeAmount + (n - 0.75) * 0.25, 0.0, 1.0);
}`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
float gm = grimeMask();
// fine dust film: blotchy, lighter than wet mud, everywhere on the machine
float gd = uDust * smoothstep(0.35, 0.95, gNoise(vGrimePos * 2.3) * 0.55 + gNoise(vGrimePos * 11.0) * 0.45) * 0.42;
diffuseColor.rgb = mix(diffuseColor.rgb, uGrimeColor * 1.55, gd);
diffuseColor.rgb = mix(diffuseColor.rgb, uGrimeColor * (0.75 + gNoise(vGrimePos*40.0)*0.4), gm);
gm = max(gm, gd);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, gm);")
      .replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= (1.0 - gm);\n#endif",
      );
  };
  material.customProgramCacheKey = () => `grime-${opts.height}-${opts.color}-${opts.amount}-${opts.dust ?? 0}`;
  return material;
}
