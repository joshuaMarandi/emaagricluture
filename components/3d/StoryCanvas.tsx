"use client";

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { Atmosphere } from "./Atmosphere";
import { CameraRig } from "./CameraRig";
import { Landscape } from "./scenes/Landscape";
import { QUALITY, type QualitySettings } from "./quality";
import { stagePos, storyState, useStoryUI } from "./story-store";
import { Effects } from "./Effects";

// Each scene is its own chunk, fetched only when the story needs it.
const SCENES: Array<React.LazyExoticComponent<ComponentType<{ density?: number }>>> = [
  lazy(() => import("./scenes/FarmScene")),
  lazy(() => import("./scenes/HarvestScene")),
  lazy(() => import("./scenes/ProcessingScene")),
  lazy(() => import("./scenes/ExportScene")),
  lazy(() => import("./scenes/PartnerScene")),
];

/**
 * Mounts a scene once the camera is within reach, pre-compiles its shaders off
 * the critical path, and hides it whenever it is out of range.
 */
function StageSlot({ index, density, mounted }: { index: number; density: number; mounted: boolean }) {
  const group = useRef<THREE.Group>(null);
  const Scene = SCENES[index];
  useFrame(() => {
    if (!group.current) return;
    group.current.visible = Math.abs(stagePos() - index) < 1.2;
  });
  if (!mounted) return null;
  return (
    <group ref={group}>
      <Suspense fallback={null}>
        <Scene density={density} />
        <Precompile target={group} />
      </Suspense>
    </group>
  );
}

function Precompile({ target }: { target: React.RefObject<THREE.Group | null> }) {
  const { gl, camera, scene } = useThree();
  useLayoutEffect(() => {
    const g = target.current;
    if (!g) return;
    const was = g.visible;
    g.visible = true;
    gl.compileAsync(g, camera, scene)
      .catch(() => {})
      .finally(() => {
        g.visible = was;
      });
  }, [gl, camera, scene, target]);
  return null;
}

/** Reports load progress and readiness once the first scene has rendered a few frames. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  const setLoad = useStoryUI((s) => s.setLoadProgress);
  useFrame(() => {
    if (done.current) return;
    frames.current++;
    setLoad(Math.min(0.7 + frames.current * 0.05, 0.98));
    if (frames.current > 6) {
      done.current = true;
      setLoad(1);
      onReady();
    }
  });
  return null;
}

function PointerParallax() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      storyState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      storyState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}

export default function StoryCanvas({ active, onReady }: { active: boolean; onReady: () => void }) {
  const tier = useStoryUI((s) => s.tier);
  const setTier = useStoryUI((s) => s.setTier);
  const quality: QualitySettings = QUALITY[tier === "high" ? "high" : "medium"];
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const [mountedUpTo, setMountedUpTo] = useState(0);
  const [ready, setReady] = useState(false);

  // Progressive mounting: farm first, then the rest one by one when the browser is idle,
  // or immediately ahead of the user if they scroll fast.
  useEffect(() => {
    if (!ready || mountedUpTo >= SCENES.length - 1) return;
    const idle =
      (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback ??
      ((cb: () => void) => window.setTimeout(cb, 250));
    const id = idle(() => setMountedUpTo((n) => n + 1), { timeout: 900 });
    return () => {
      if (typeof id === "number") window.clearTimeout(id);
    };
  }, [ready, mountedUpTo]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const need = Math.min(SCENES.length - 1, Math.ceil(storyState.target * (SCENES.length - 1)) + 1);
      setMountedUpTo((n) => (need > n ? need : n));
      raf = window.setTimeout(loop, 300) as unknown as number;
    };
    loop();
    return () => window.clearTimeout(raf);
  }, []);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={dpr}
      shadows={quality.shadows}
      camera={{ fov: 40, near: 0.1, far: 700, position: [6.4, 2.6, 9.4] }}
      gl={{
        antialias: !quality.postprocessing,
        powerPreference: "high-performance",
        stencil: false,
        alpha: false,
      }}
      onCreated={({ gl, scene }) => {
        scene.environmentIntensity = 0.65;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.92;
        useStoryUI.getState().setLoadProgress(0.7);
      }}
      aria-hidden
    >
      <PerformanceMonitor
        bounds={() => [42, 58]}
        flipflops={3}
        onDecline={() => setDpr((d) => Math.max(0.85, +(d - 0.25).toFixed(2)))}
        onFallback={() => tier === "high" && setTier("medium")}
      />
      <PointerParallax />
      <Atmosphere quality={quality} />
      <Landscape density={quality.density} />
      {SCENES.map((_, i) => (
        <StageSlot key={i} index={i} density={quality.density} mounted={i <= mountedUpTo} />
      ))}
      <CameraRig />
      {quality.postprocessing && <Effects dof={quality.depthOfField} />}
      <ReadySignal
        onReady={() => {
          setReady(true);
          onReady();
        }}
      />
    </Canvas>
  );
}
