"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import type { DepthOfFieldEffect } from "postprocessing";
import { cameraTarget } from "./Atmosphere";

/** Light, filmic post-processing (high tier only): soft bloom, gentle DoF, vignette. */
export function Effects({ dof }: { dof: boolean }) {
  const dofRef = useRef<DepthOfFieldEffect>(null);
  useFrame(() => {
    const e = dofRef.current;
    if (e?.target) e.target.copy(cameraTarget);
  });

  if (!dof) {
    return (
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={0.45} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
        <Vignette offset={0.32} darkness={0.42} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={0.45} luminanceThreshold={0.92} luminanceSmoothing={0.2} />
      <DepthOfField ref={dofRef} target={[0, 0, 0]} worldFocusRange={14} bokehScale={1.6} resolutionScale={0.5} />
      <Vignette offset={0.32} darkness={0.42} />
    </EffectComposer>
  );
}
