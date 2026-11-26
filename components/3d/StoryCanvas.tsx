"use client";

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { Atmosphere } from "./Atmosphere";
import { CameraRig } from "./CameraRig";
import { Landscape } from "./scenes/Landscape";
import { QUALITY, type QualitySettings } from "./quality";
import { stagePos, storyState, useStoryUI } from "./story-store";
import { Effects } from "./Effects";

/** `?snap=1` (automated stills/screenshots): no adaptive quality changes. */
const SNAP = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("snap");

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
function StageSlot({ index, density, mounted, children }: { index: number; density: number; mounted: boolean; children?: React.ReactNode }) {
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
        {children}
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

/** Maps real asset download progress (textures, sky) onto the branded loader bar. */
function AssetProgress() {
  useEffect(
    () =>
      // subscribe outside React render: the loading manager reports during render
      useProgress.subscribe((s) => {
        queueMicrotask(() => useStoryUI.getState().setLoadProgress(0.35 + (s.progress / 100) * 0.55));
      }),
    [],
  );
  return null;
}

/** Reports readiness once the first scene (with its textures) has rendered a few frames. */
function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  const setLoad = useStoryUI((s) => s.setLoadProgress);
  useFrame(() => {
    if (done.current) return;
    frames.current++;
    setLoad(Math.min(0.9 + frames.current * 0.015, 0.98));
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
      onCreated={({ gl, scene, camera }) => {
        if (process.env.NODE_ENV !== "production") (window as unknown as { __ema?: unknown }).__ema = { scene, camera, gl };
        scene.environmentIntensity = 0.65;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.92;
        useStoryUI.getState().setLoadProgress(0.4);
      }}
      aria-hidden
    >
      {!SNAP && (
      <PerformanceMonitor
        bounds={() => [42, 58]}
        flipflops={3}
        onDecline={() => setDpr((d) => Math.max(0.85, +(d - 0.25).toFixed(2)))}
        onFallback={() => tier === "high" && setTier("medium")}
      />
      )}
      <PointerParallax />
      <AssetProgress />
      <CameraRig />
      <Suspense fallback={null}>
        <Atmosphere quality={quality} />
        <Landscape density={quality.density} />
        {SCENES.map((_, i) => (
          <StageSlot key={i} index={i} density={quality.density} mounted={i <= mountedUpTo}>
            {i === 0 && (
              <ReadySignal
                onReady={() => {
                  setReady(true);
                  onReady();
                }}
              />
            )}
          </StageSlot>
        ))}
      </Suspense>
      {quality.postprocessing && <Effects dof={quality.depthOfField} />}
    </Canvas>
  );
}
