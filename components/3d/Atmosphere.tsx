"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { stagePos } from "./story-store";
import type { QualitySettings } from "./quality";

/** Per-stage mood: sky top / horizon colours, sun direction, sun warmth. */
const MOODS = [
  { top: "#8fbad8", horizon: "#f4e6c6", ground: "#e9dcc0", sun: [0.55, 0.62, 0.55], sunColor: "#fff1d6", sunI: 3.0 }, // morning farm
  { top: "#a6c1d6", horizon: "#f6d9a4", ground: "#eedcb4", sun: [0.35, 0.5, 0.7], sunColor: "#ffe2b0", sunI: 3.2 }, // golden harvest
  { top: "#c9dbe6", horizon: "#f5f6f1", ground: "#eef0ea", sun: [0.4, 0.75, 0.5], sunColor: "#fffaf0", sunI: 2.6 }, // bright processing
  { top: "#86b2d6", horizon: "#e9f1f5", ground: "#e8eef0", sun: [0.3, 0.7, 0.65], sunColor: "#ffffff", sunI: 2.8 }, // export blue
  { top: "#bcd6c4", horizon: "#f5f8ee", ground: "#eef3e6", sun: [0.4, 0.7, 0.6], sunColor: "#fffbea", sunI: 2.6 }, // partner mint
].map((m) => ({
  top: new THREE.Color(m.top),
  horizon: new THREE.Color(m.horizon),
  ground: new THREE.Color(m.ground),
  sun: new THREE.Vector3(...(m.sun as [number, number, number])).normalize(),
  sunColor: new THREE.Color(m.sunColor),
  sunI: m.sunI,
}));

function sampleMood(pos: number, out: { top: THREE.Color; horizon: THREE.Color; ground: THREE.Color; sun: THREE.Vector3; sunColor: THREE.Color; sunI: number }) {
  const i = Math.min(MOODS.length - 2, Math.max(0, Math.floor(pos)));
  const f = THREE.MathUtils.clamp(pos - i, 0, 1);
  const a = MOODS[i];
  const b = MOODS[i + 1];
  out.top.copy(a.top).lerp(b.top, f);
  out.horizon.copy(a.horizon).lerp(b.horizon, f);
  out.ground.copy(a.ground).lerp(b.ground, f);
  out.sun.copy(a.sun).lerp(b.sun, f).normalize();
  out.sunColor.copy(a.sunColor).lerp(b.sunColor, f);
  out.sunI = THREE.MathUtils.lerp(a.sunI, b.sunI, f);
  return out;
}

export const cameraTarget = new THREE.Vector3();

/** Gradient sky dome + fog + sun + image-based lighting, all keyed to story progress. */
export function Atmosphere({ quality }: { quality: QualitySettings }) {
  const { scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dome = useRef<THREE.Mesh>(null);
  const mood = useMemo(
    () => ({ top: new THREE.Color(), horizon: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Vector3(), sunColor: new THREE.Color(), sunI: 3 }),
    [],
  );

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uGround: { value: new THREE.Color() },
          uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main(){
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);
            gl_Position = p.xyww;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGround; uniform vec3 uSunDir;
          varying vec3 vDir;
          void main(){
            float h = vDir.y;
            vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(smoothstep(0.0, 0.55, h), 0.8)) : mix(uHorizon, uGround, smoothstep(0.0, -0.2, h));
            float s = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
            col += vec3(1.0, 0.92, 0.75) * (pow(s, 64.0) * 0.6 + pow(s, 6.0) * 0.12);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );

  const fog = useMemo(() => new THREE.Fog("#f4e6c6", 55, 210), []);
  useEffect(() => {
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog]);

  useFrame(({ camera }) => {
    sampleMood(stagePos(), mood);
    skyMat.uniforms.uTop.value.copy(mood.top);
    skyMat.uniforms.uHorizon.value.copy(mood.horizon);
    skyMat.uniforms.uGround.value.copy(mood.ground);
    skyMat.uniforms.uSunDir.value.copy(mood.sun);
    fog.color.copy(mood.horizon);
    if (dome.current) dome.current.position.copy(camera.position);
    if (sun.current) {
      sun.current.position.copy(cameraTarget).addScaledVector(mood.sun, 40);
      sun.current.target.position.copy(cameraTarget);
      sun.current.target.updateMatrixWorld();
      sun.current.color.copy(mood.sunColor);
      sun.current.intensity = mood.sunI;
    }
    if (hemi.current) {
      hemi.current.color.copy(mood.top);
      hemi.current.groundColor.copy(mood.ground).multiplyScalar(0.7);
    }
  });

  return (
    <>
      <mesh ref={dome} material={skyMat} frustumCulled={false} renderOrder={-1}>
        <sphereGeometry args={[400, 32, 16]} />
      </mesh>
      <hemisphereLight ref={hemi} intensity={0.45} />
      <directionalLight
        ref={sun}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      {/* Procedural HDR environment (no download): soft sky dome + studio strips for glossy paint */}
      <Environment resolution={quality.tier === "high" ? 256 : 128} frames={1}>
        <Lightformer form="rect" intensity={1.6} color="#fff8e8" scale={[20, 6, 1]} position={[0, 8, -8]} />
        <Lightformer form="rect" intensity={2.2} color="#ffffff" scale={[10, 2, 1]} position={[-8, 4, 6]} rotation-y={Math.PI / 3} />
        <Lightformer form="rect" intensity={1.2} color="#dfeaf2" scale={[10, 2, 1]} position={[8, 3, 6]} rotation-y={-Math.PI / 3} />
        <Lightformer form="ring" intensity={2.5} color="#fff1d6" scale={3} position={[6, 10, 4]} />
        <mesh scale={50}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="#cfdde4" side={THREE.BackSide} />
        </mesh>
      </Environment>
    </>
  );
}
