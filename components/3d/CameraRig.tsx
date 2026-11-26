"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { STAGE_COUNT, storyState } from "./story-store";
import { cameraTarget } from "./Atmosphere";
import { damp } from "./utils";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Camera position + look target for each stage (world space). */
const KEYS = [
  { pos: v(6.4, 2.6, 9.4), look: v(0.4, 1.3, 0.2) }, // farm — 3/4 front of the tractor
  { pos: v(65, 8.4, 15.5), look: v(54.5, 1.4, -2.6) }, // harvest — avocado orchard + crate trailer
  { pos: v(138, 8.2, 22), look: v(126.5, 1.6, -3.2) }, // processing — hall, loading dock and trucks
  { pos: v(168.4, 6.0, 16.2), look: v(168, 5.2, -2) }, // export — globe
  { pos: v(215, 5.2, 18.5), look: v(215, 4.4, 0) }, // partners — network
];
/** Arc height / pull-back between consecutive stages (gives a gliding drone move). */
const LIFT = [
  { up: 6, back: 5 },
  { up: 5, back: 3 },
  { up: 7, back: 6 },
  { up: 3, back: 4 },
];

/** `?snap=1` disables smoothing — used for automated screenshots on slow software GL. */
const SNAP = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("snap");

/** Extra pull-back per stage on portrait screens so wide subjects still fit. */
const PORTRAIT_ZOOM = [1, 1.12, 1.08, 1.18, 1.5];

const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

function bezier(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, t: number, out: THREE.Vector3) {
  const u = 1 - t;
  return out
    .copy(p0)
    .multiplyScalar(u * u * u)
    .addScaledVector(p1, 3 * u * u * t)
    .addScaledVector(p2, 3 * u * t * t)
    .addScaledVector(p3, t * t * t);
}

/**
 * Drives the camera along cubic-bezier arcs between stage keyframes, eased so
 * the camera dwells on each stage. Also frames the subject for the layout:
 * desktop → subject shifted right (copy on the left); portrait → subject raised
 * (copy at the bottom).
 */
export function CameraRig() {
  const { camera, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;

  const segs = useMemo(
    () =>
      LIFT.map((l, i) => {
        const a = KEYS[i];
        const b = KEYS[i + 1];
        const dir = b.pos.clone().sub(a.pos);
        const up = new THREE.Vector3(0, l.up, l.back);
        return {
          p0: a.pos,
          p1: a.pos.clone().addScaledVector(dir, 0.28).add(up),
          p2: b.pos.clone().addScaledVector(dir, -0.28).add(up),
          p3: b.pos,
          l0: a.look,
          l3: b.look,
          lookLift: new THREE.Vector3(0, l.up * 0.35, 0),
        };
      }),
    [],
  );
  const tmp = useMemo(
    () => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), lookSmooth: new THREE.Vector3(), first: true, portrait: false }),
    [],
  );

  useEffect(() => {
    const aspect = size.width / size.height;
    const portrait = aspect < 0.85;
    tmp.portrait = portrait;
    cam.fov = portrait ? 56 : aspect < 1.25 ? 48 : 40;
    if (aspect > 1.15) {
      cam.setViewOffset(size.width, size.height, -size.width * 0.15, 0, size.width, size.height);
    } else if (portrait) {
      cam.setViewOffset(size.width, size.height, 0, size.height * 0.16, size.width, size.height);
    } else {
      cam.clearViewOffset();
    }
    cam.updateProjectionMatrix();
  }, [cam, size.width, size.height, tmp]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    storyState.smooth = SNAP ? storyState.target : damp(storyState.smooth, storyState.target, 3.2, dt);
    if (Math.abs(storyState.smooth - storyState.target) < 1e-5) storyState.smooth = storyState.target;

    const s = storyState.smooth * (STAGE_COUNT - 1);
    const i = Math.min(segs.length - 1, Math.floor(s));
    const f = THREE.MathUtils.clamp(s - i, 0, 1);
    const e = smootherstep(f);
    const seg = segs[i];

    bezier(seg.p0, seg.p1, seg.p2, seg.p3, e, tmp.pos);
    tmp.look.lerpVectors(seg.l0, seg.l3, e).addScaledVector(seg.lookLift, Math.sin(Math.PI * e));
    if (tmp.portrait) {
      const zoom = THREE.MathUtils.lerp(PORTRAIT_ZOOM[i], PORTRAIT_ZOOM[i + 1], e);
      tmp.pos.sub(tmp.look).multiplyScalar(zoom).add(tmp.look);
    }

    // living camera: gentle idle drift + pointer parallax
    const t = state.clock.elapsedTime;
    tmp.pos.x += Math.sin(t * 0.21) * 0.22 + storyState.pointerX * 0.45;
    tmp.pos.y += Math.sin(t * 0.33) * 0.1 + storyState.pointerY * 0.2;

    if (tmp.first || SNAP) {
      camera.position.copy(tmp.pos);
      tmp.lookSmooth.copy(tmp.look);
      tmp.first = false;
    } else {
      camera.position.x = damp(camera.position.x, tmp.pos.x, 6, dt);
      camera.position.y = damp(camera.position.y, tmp.pos.y, 6, dt);
      camera.position.z = damp(camera.position.z, tmp.pos.z, 6, dt);
      tmp.lookSmooth.x = damp(tmp.lookSmooth.x, tmp.look.x, 6, dt);
      tmp.lookSmooth.y = damp(tmp.lookSmooth.y, tmp.look.y, 6, dt);
      tmp.lookSmooth.z = damp(tmp.lookSmooth.z, tmp.look.z, 6, dt);
    }
    camera.lookAt(tmp.lookSmooth);
    cameraTarget.copy(tmp.lookSmooth);
  });

  return null;
}
