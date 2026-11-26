"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getSoftSprite } from "./utils";

export type EmitterConfig = {
  count: number;
  color: string;
  size: number;
  /** seconds */
  life: [number, number];
  /** spawn box half-extents around origin (local) */
  spread: [number, number, number];
  velocity: [number, number, number];
  velocityJitter: [number, number, number];
  gravity?: number;
  opacity?: number;
  /** additive for glow, normal for dust */
  additive?: boolean;
  /** grow factor over life */
  grow?: number;
};

const vertex = /* glsl */ `
attribute float aAge;
attribute float aLife;
attribute float aSeed;
uniform float uSize;
uniform float uGrow;
uniform float uPixelRatio;
varying float vAlpha;
void main() {
  float t = clamp(aAge / aLife, 0.0, 1.0);
  vAlpha = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.55, 1.0, t)) * step(0.0, aAge);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = uSize * (0.6 + aSeed * 0.8) * (1.0 + t * uGrow);
  gl_PointSize = s * uPixelRatio * (300.0 / -mv.z);
}`;

const fragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  vec4 tex = texture2D(uMap, gl_PointCoord);
  float a = tex.a * vAlpha * uOpacity;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * GPU-light particle emitter (one draw call). Particles are recycled in place;
 * no allocations in the frame loop. Set `active` false to let it drain.
 */
export function Emitter({
  config,
  position = [0, 0, 0],
  active = true,
  rate = 1,
}: {
  config: EmitterConfig;
  /** spawn point (local), or a function returning it each frame (world-space trails) */
  position?: [number, number, number] | (() => [number, number, number]);
  active?: boolean | (() => boolean);
  /** emission multiplier (or function for dynamic rate) */
  rate?: number | (() => number);
}) {
  const { count } = config;
  const points = useRef<THREE.Points>(null);

  const { geometry, velocities, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const age = new Float32Array(count).fill(-1);
    const life = new Float32Array(count);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      seed[i] = Math.random();
      life[i] = config.life[0] + Math.random() * (config.life[1] - config.life[0]);
      // stagger initial ages so the emitter starts "warm"
      age[i] = -Math.random() * life[i];
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aAge", new THREE.BufferAttribute(age, 1));
    g.setAttribute("aLife", new THREE.BufferAttribute(life, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: config.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uMap: { value: getSoftSprite() },
        uColor: { value: new THREE.Color(config.color) },
        uSize: { value: config.size },
        uGrow: { value: config.grow ?? 1.5 },
        uOpacity: { value: config.opacity ?? 0.6 },
        uPixelRatio: { value: 1 },
      },
    });
    return { geometry: g, velocities: new Float32Array(count * 3), material: mat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    const isActive = typeof active === "function" ? active() : active;
    const r = typeof rate === "function" ? rate() : rate;
    const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
    const age = geometry.getAttribute("aAge") as THREE.BufferAttribute;
    const life = geometry.getAttribute("aLife") as THREE.BufferAttribute;
    const g = config.gravity ?? 0;
    const origin = typeof position === "function" ? position() : position;
    const spawn = (i: number) => {
      pos.setXYZ(
        i,
        origin[0] + (Math.random() * 2 - 1) * config.spread[0],
        origin[1] + (Math.random() * 2 - 1) * config.spread[1],
        origin[2] + (Math.random() * 2 - 1) * config.spread[2],
      );
      velocities[i * 3] = config.velocity[0] + (Math.random() * 2 - 1) * config.velocityJitter[0];
      velocities[i * 3 + 1] = config.velocity[1] + (Math.random() * 2 - 1) * config.velocityJitter[1];
      velocities[i * 3 + 2] = config.velocity[2] + (Math.random() * 2 - 1) * config.velocityJitter[2];
    };
    for (let i = 0; i < count; i++) {
      const prev = age.getX(i);
      let a = prev + dt;
      const l = life.getX(i);
      if (a >= l) {
        // died → respawn now, or wait a little if the emitter is idle / throttled
        if (isActive && Math.random() < r) {
          a = 0;
          spawn(i);
        } else {
          a = -Math.random() * 0.4;
        }
      } else if (prev < 0 && a >= 0) {
        // delayed start crossed zero
        if (isActive) spawn(i);
        else a = -Math.random() * 0.4;
      }
      if (a > 0) {
        velocities[i * 3 + 1] -= g * dt;
        pos.setXYZ(
          i,
          pos.getX(i) + velocities[i * 3] * dt,
          pos.getY(i) + velocities[i * 3 + 1] * dt,
          pos.getZ(i) + velocities[i * 3 + 2] * dt,
        );
      }
      age.setX(i, a);
    }
    pos.needsUpdate = true;
    age.needsUpdate = true;
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}
