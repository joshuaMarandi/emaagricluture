"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { QualitySettings } from "./quality";

export const cameraTarget = new THREE.Vector3();

/**
 * Direction of the sun in the sky photo (kloofendal_48d_partly_cloudy_puresky,
 * Poly Haven, CC0): u≈0.60, v≈0.77 of the equirect → azimuth 36°, elevation 48°.
 * The directional light uses the same direction so shadows match the sky.
 */
const SUN_DIR = new THREE.Vector3(0.541, 0.743, 0.393).normalize();
const HAZE = "#cfd9e4";

/** Real photographed sky as background + image-based lighting, matched sun, distance haze. */
export function Atmosphere({ quality }: { quality: QualitySettings }) {
  const { scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const sky = useTexture(quality.tier === "high" ? "/textures/sky-3k.jpg" : "/textures/sky-2k.jpg");

  // aerial perspective: far enough that the mountains keep their shape and colour
  const fog = useMemo(() => new THREE.Fog(HAZE, 90, 520), []);

  useEffect(() => {
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.colorSpace = THREE.SRGBColorSpace;
    sky.needsUpdate = true;
    scene.background = sky;
    scene.environment = sky;
    scene.backgroundIntensity = 1;
    scene.environmentIntensity = 0.85;
    scene.fog = fog;
    return () => {
      scene.background = null;
      scene.environment = null;
      scene.fog = null;
    };
  }, [scene, sky, fog]);

  useFrame(() => {
    if (!sun.current) return;
    sun.current.position.copy(cameraTarget).addScaledVector(SUN_DIR, 45);
    sun.current.target.position.copy(cameraTarget);
    sun.current.target.updateMatrixWorld();
  });

  return (
    <>
      <hemisphereLight args={["#dbe8f5", "#8a7356", 0.35]} />
      <directionalLight
        ref={sun}
        color="#fff3e0"
        intensity={3.1}
        castShadow={quality.shadows}
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={110}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
      />
    </>
  );
}
