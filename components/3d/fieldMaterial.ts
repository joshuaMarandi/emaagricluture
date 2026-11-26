"use client";

import * as THREE from "three";

export type FieldUniforms = {
  uOffset: { value: number };
  uHalf: { value: number };
  uTime: { value: number };
  uSway: { value: number };
  /** harvest: local X of the cutter bar; instances behind it inside the lane become stubble */
  uCutX: { value: number };
  uLaneMin: { value: number };
  uLaneMax: { value: number };
  uCut: { value: number };
};

/**
 * Patches a MeshStandardMaterial used by an InstancedMesh so that:
 *  - every instance scrolls along -X by `uOffset` and wraps inside ±uHalf (seamless treadmill),
 *  - instances fade (shrink) near the wrap edges so the loop is invisible,
 *  - tall plants sway in the wind (height² weighted),
 *  - optionally, a harvested swath is rendered as short stubble.
 */
export function makeFieldMaterial(base: THREE.MeshStandardMaterial, opts: { half: number; sway?: number; cut?: boolean }) {
  const uniforms: FieldUniforms = {
    uOffset: { value: 0 },
    uHalf: { value: opts.half },
    uTime: { value: 0 },
    uSway: { value: opts.sway ?? 0 },
    uCutX: { value: 0 },
    uLaneMin: { value: -2 },
    uLaneMax: { value: 2 },
    uCut: { value: opts.cut ? 1 : 0 },
  };

  base.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
uniform float uOffset;
uniform float uHalf;
uniform float uTime;
uniform float uSway;
uniform float uCutX;
uniform float uLaneMin;
uniform float uLaneMax;
uniform float uCut;`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mat4 fIM = instanceMatrix;
  float fSpan = uHalf * 2.0;
  float fPx = mod(fIM[3].x - uOffset + uHalf, fSpan) - uHalf;
  fIM[3].x = fPx;
  float fPz = fIM[3].z;
  float fEdge = smoothstep(uHalf, uHalf - 3.5, abs(fPx));
  float fH = max(transformed.y, 0.0);
  vec3 fLocal = transformed;
  // stubble: squash height for fHarvested area
  if (uCut > 0.5) {
    bool fInLane = fPz > uLaneMin && fPz < uLaneMax;
    bool fHarvested = fPz >= uLaneMax || (fInLane && fPx < uCutX);
    if (fHarvested) { fLocal.y *= 0.16; fH *= 0.16; }
  }
  // wind sway, stronger at the tips
  float fW = sin(uTime * 1.7 + fPx * 0.55 + fPz * 0.35) * 0.6 + sin(uTime * 2.9 + fPx * 1.3) * 0.4;
  fLocal.x += fW * uSway * fH * fH;
  fLocal.z += fW * uSway * 0.4 * fH * fH;
  fLocal *= fEdge;
  mvPosition = fIM * vec4(fLocal, 1.0);
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
      );
  };
  base.customProgramCacheKey = () => `field-${opts.cut ? 1 : 0}`;
  return uniforms;
}
