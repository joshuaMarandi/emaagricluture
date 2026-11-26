"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, BrightnessContrast, DepthOfField, EffectComposer, HueSaturation, N8AO, Vignette } from "@react-three/postprocessing";
import type { DepthOfFieldEffect } from "postprocessing";
import { cameraTarget } from "./Atmosphere";
import { CINEMA } from "./quality";

/**
 * Filmic post-processing (high tier only):
 *  - N8AO ambient occlusion: contact shading under the tractor, between crates,
 *    inside wheel arches and tree canopies; the biggest single realism win,
 *  - soft bloom on headlights / sun glints,
 *  - gentle depth of field on the subject,
 *  - a light camera-like grade (slightly less saturated, a touch more contrast)
 *    so painted surfaces read as real paint rather than plastic.
 */
export function Effects({ dof }: { dof: boolean }) {
  const dofRef = useRef<DepthOfFieldEffect>(null);
  useFrame(() => {
    const e = dofRef.current;
    if (e?.target) e.target.copy(cameraTarget);
  });

  const ao = (
    <N8AO
      aoRadius={1.6}
      distanceFalloff={0.6}
      intensity={CINEMA ? 3.2 : 2.6}
      quality={CINEMA ? "ultra" : "medium"}
      halfRes={!CINEMA}
      depthAwareUpsampling
      color="#1d150c"
    />
  );
  const grade = (
    <>
      <HueSaturation saturation={-0.1} />
      <BrightnessContrast contrast={0.06} />
    </>
  );

  if (!dof) {
    return (
      <EffectComposer multisampling={CINEMA ? 8 : 4} enableNormalPass={false}>
        {ao}
        <Bloom mipmapBlur intensity={0.4} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
        {grade}
        <Vignette offset={0.32} darkness={0.4} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={CINEMA ? 8 : 4} enableNormalPass={false}>
      {ao}
      <Bloom mipmapBlur intensity={0.4} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
      <DepthOfField ref={dofRef} target={[0, 0, 0]} worldFocusRange={14} bokehScale={CINEMA ? 2.2 : 1.6} resolutionScale={CINEMA ? 1 : 0.5} />
      {grade}
      <Vignette offset={0.32} darkness={0.4} />
    </EffectComposer>
  );
}
