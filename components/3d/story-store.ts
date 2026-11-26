"use client";

import { create } from "zustand";

export const STAGES = ["farm", "harvest", "process", "export", "partner"] as const;
export type StageKey = (typeof STAGES)[number];
export const STAGE_COUNT = STAGES.length;

/**
 * Hot-path state shared between the scroll driver and the render loop.
 * Mutated every frame; never put it in React state.
 */
export const storyState = {
  /** raw scroll progress through the story, 0..1 */
  target: 0,
  /** smoothed progress, written by the camera rig */
  smooth: 0,
  /** pointer position, -1..1, for subtle parallax */
  pointerX: 0,
  pointerY: 0,
};

/** Smoothed progress mapped to "stage space": 0 = farm … 4 = partner. */
export const stagePos = () => storyState.smooth * (STAGE_COUNT - 1);

/** 0..1 weight of how "present" a stage is (1 when centred, 0 at ±1 stage away). */
export const stageWeight = (i: number) => Math.max(0, 1 - Math.abs(stagePos() - i));

export type QualityTier = "high" | "medium" | "low";

type UIState = {
  stage: number;
  ready: boolean;
  loadProgress: number;
  tier: QualityTier;
  /** true once the client has detected the device tier */
  tierKnown: boolean;
  setStage: (s: number) => void;
  setReady: (r: boolean) => void;
  setLoadProgress: (p: number) => void;
  setTier: (t: QualityTier) => void;
};

/** Low-frequency UI state (stepper, loader). */
export const useStoryUI = create<UIState>((set) => ({
  stage: 0,
  ready: false,
  loadProgress: 0,
  tier: "high",
  tierKnown: false,
  setStage: (stage) => set((s) => (s.stage === stage ? s : { stage })),
  setReady: (ready) => set({ ready }),
  setLoadProgress: (loadProgress) => set((s) => ({ loadProgress: Math.max(s.loadProgress, loadProgress) })),
  setTier: (tier) => set({ tier, tierKnown: true }),
}));
