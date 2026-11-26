"use client";

import { useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { Wheel } from "./Wheel";
import { getGrilleTexture, loftBody } from "./shapes";
import { brand } from "@/lib/brand";

const CAB_X1 = 1.9; // cab front face (cab-local)
const CAB_W = 1.1; // cab half-width

/**
 * Refrigerated box truck in EMA livery (cab-over style). Faces +X; the rear
 * doors are at -X. `doorsOpen` swings the rear doors for loading.
 */
export function Truck({ doorsOpen = false, ...props }: Omit<ThreeElements["group"], "ref"> & { doorsOpen?: boolean }) {
  const m = getMaterials();
  const logo = useTexture("/brand/logo-sm.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  const cab = useMemo(
    () =>
      loftBody({
        x0: 0,
        x1: CAB_X1,
        halfW: () => CAB_W,
        bottom: () => 0.95,
        // roof rises slightly toward the back (sleeper-less day cab)
        top: (x) => 2.8 - x * 0.03,
        rTop: 0.26,
        rBot: 0.05,
        noseLen: 0.38,
        noseDrop: 0.25,
      }),
    [],
  );
  const grilleMat = useMemo(() => {
    const t = getGrilleTexture().clone();
    t.repeat.set(3, 1.1);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
  const BOX_L = 5.6;
  const BOX_X = -1.15; // box centre
  const BOX_H = 2.65;
  const BOX_Y = 2.1;
  const BOX_W = 2.4;
  const fx = CAB_X1 + 0.006; // just in front of the cab face
  const frontW = cab.frontHalfW;

  return (
    <group {...props}>
      {/* chassis rails */}
      {[-1, 1].map((s) => (
        <mesh key={`rail${s}`} position={[0.0, 0.62, s * 0.42]} material={m.chassis} castShadow>
          <boxGeometry args={[8.0, 0.26, 0.1]} />
        </mesh>
      ))}
      <mesh position={[0.2, 0.55, 0]} material={m.chassis}>
        <boxGeometry args={[7.2, 0.12, 0.8]} />
      </mesh>
      {/* wheels: single front, dual rear */}
      {[-1, 1].map((s) => (
        <Wheel key={`f${s}`} radius={0.5} width={0.3} lugs={0} rim="steel" position={[2.65, 0.5, s * 1.0]} rotation-y={s < 0 ? Math.PI : 0} />
      ))}
      {[-1, 1].map((s) => (
        <Wheel key={`r${s}`} radius={0.5} width={0.28} lugs={0} rim="steel" dual position={[-2.3, 0.5, s * 1.12]} rotation-y={s < 0 ? Math.PI : 0} />
      ))}
      {/* front wheel arches (black plastic) */}
      {[-1, 1].map((s) => (
        <mesh key={`arch${s}`} position={[2.65, 0.5, s * 1.06]} rotation-x={Math.PI / 2} material={m.chassis}>
          <cylinderGeometry args={[0.64, 0.64, 0.34, 24, 1, true, Math.PI * 0.45, Math.PI * 1.1]} />
        </mesh>
      ))}
      {/* fuel tank (one side) + battery box (other side) */}
      <mesh position={[0.6, 0.72, -0.82]} rotation-z={Math.PI / 2} material={m.steel} castShadow>
        <cylinderGeometry args={[0.27, 0.27, 1.2, 24]} />
      </mesh>
      {[0.15, 1.05].map((x) => (
        <mesh key={`strap${x}`} position={[x, 0.72, -0.82]} rotation-z={Math.PI / 2} material={m.chassis}>
          <cylinderGeometry args={[0.28, 0.28, 0.05, 24]} />
        </mesh>
      ))}
      <RoundedBox args={[0.9, 0.5, 0.45]} radius={0.04} position={[0.6, 0.75, 0.82]} material={m.charcoal} castShadow />
      {/* side underrun guards between the axles */}
      {[-1, 1].map((s) =>
        [0.48, 0.78].map((y) => (
          <mesh key={`g${s}${y}`} position={[-0.3, y, s * 1.17]} material={m.darkSteel}>
            <boxGeometry args={[2.6, 0.08, 0.04]} />
          </mesh>
        )),
      )}
      {/* mud flaps + rear underrun bar */}
      {[-1, 1].map((s) => (
        <mesh key={`mf${s}`} position={[-2.98, 0.48, s * 1.12]} material={m.rubber}>
          <boxGeometry args={[0.02, 0.62, 0.56]} />
        </mesh>
      ))}
      <mesh position={[-3.98, 0.52, 0]} material={m.darkSteel}>
        <boxGeometry args={[0.12, 0.14, 2.2]} />
      </mesh>

      {/* ── cab ── */}
      <group position={[1.9, 0, 0]}>
        <mesh geometry={cab.geometry} material={m.whiteTruckPaint} castShadow receiveShadow />
        {/* windscreen, wipers, sun visor */}
        <mesh position={[fx, 2.2, 0]} rotation-y={Math.PI / 2} material={m.tintedGlass}>
          <planeGeometry args={[frontW * 2 - 0.08, 0.82]} />
        </mesh>
        {[-0.35, 0.35].map((z) => (
          <mesh key={`wp${z}`} position={[fx + 0.01, 1.92, z]} rotation-x={z > 0 ? 0.25 : -0.25} material={m.chassis}>
            <boxGeometry args={[0.02, 0.02, 0.62]} />
          </mesh>
        ))}
        <RoundedBox args={[0.3, 0.08, frontW * 2]} radius={0.03} position={[fx + 0.1, 2.68, 0]} material={m.chassis} />
        {/* roof marker lights */}
        {[-0.45, 0, 0.45].map((z) => (
          <mesh key={`mk${z}`} position={[1.6, 2.78, z]} material={m.amber}>
            <boxGeometry args={[0.08, 0.05, 0.12]} />
          </mesh>
        ))}
        {/* grille + badge */}
        <mesh position={[fx, 1.42, 0]} rotation-y={Math.PI / 2} material={grilleMat}>
          <planeGeometry args={[frontW * 2 - 0.2, 0.46]} />
        </mesh>
        <mesh position={[fx + 0.002, 1.79, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[0.56, 0.27]} />
          <meshStandardMaterial map={logo} transparent roughness={0.35} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
        {/* bumper with headlights + fog lights */}
        <RoundedBox args={[0.26, 0.34, CAB_W * 2 + 0.1]} radius={0.06} position={[CAB_X1 + 0.06, 1.0, 0]} material={m.darkSteel} castShadow />
        {[-1, 1].map((s) => (
          <group key={`hl${s}`}>
            <RoundedBox args={[0.04, 0.16, 0.36]} radius={0.02} position={[CAB_X1 + 0.19, 1.08, s * 0.78]} material={m.chrome} />
            <mesh position={[CAB_X1 + 0.215, 1.08, s * 0.78]} rotation-y={Math.PI / 2} material={m.headlight}>
              <planeGeometry args={[0.32, 0.12]} />
            </mesh>
            <mesh position={[CAB_X1 + 0.2, 0.92, s * 0.42]} rotation-z={Math.PI / 2} material={m.headlight}>
              <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
            </mesh>
          </group>
        ))}
        {/* sides: door windows, door seams, handles, steps, green stripe */}
        {[-1, 1].map((s) => (
          <group key={`side${s}`} position={[0, 0, s * (CAB_W + 0.004)]} rotation-y={s < 0 ? Math.PI : 0}>
            {/* in the flipped group local +x points backwards on the -z side */}
            <group scale-x={s}>
              <mesh position={[1.05, 2.27, 0]} material={m.tintedGlass}>
                <planeGeometry args={[0.82, 0.7]} />
              </mesh>
              <mesh position={[0.18, 2.27, 0]} material={m.tintedGlass}>
                <planeGeometry args={[0.35, 0.5]} />
              </mesh>
              {/* door seams */}
              {[0.52, 1.56].map((x) => (
                <mesh key={x} position={[x, 1.8, 0.001]} material={m.chassis}>
                  <planeGeometry args={[0.012, 1.7]} />
                </mesh>
              ))}
              <mesh position={[1.04, 0.97, 0.001]} material={m.chassis}>
                <planeGeometry args={[1.04, 0.012]} />
              </mesh>
              <mesh position={[0.7, 1.86, 0.02]} material={m.chrome}>
                <boxGeometry args={[0.16, 0.03, 0.03]} />
              </mesh>
              <mesh position={[0.95, 1.4, 0.002]} material={m.leafPaint}>
                <planeGeometry args={[1.7, 0.12]} />
              </mesh>
            </group>
          </group>
        ))}
        {[-1, 1].map((s) =>
          [0.42, 0.72].map((y) => (
            <mesh key={`step${s}${y}`} position={[1.05, y, s * (CAB_W - 0.08)]} material={m.darkSteel}>
              <boxGeometry args={[0.5, 0.04, 0.26]} />
            </mesh>
          )),
        )}
        {/* mirrors on arms */}
        {[-1, 1].map((s) => (
          <group key={`m${s}`} position={[1.7, 2.3, s * (CAB_W + 0.02)]}>
            <mesh position={[0.05, 0, s * 0.14]} rotation-x={s * 0.15} material={m.chassis}>
              <boxGeometry args={[0.03, 0.03, 0.3]} />
            </mesh>
            <RoundedBox args={[0.06, 0.46, 0.2]} radius={0.025} position={[0.08, -0.08, s * 0.3]} material={m.chassis} />
            <RoundedBox args={[0.05, 0.16, 0.16]} radius={0.02} position={[0.08, -0.42, s * 0.28]} material={m.chassis} />
          </group>
        ))}
      </group>

      {/* ── insulated box body ── */}
      <RoundedBox args={[BOX_L, BOX_H, BOX_W]} radius={0.05} smoothness={3} position={[BOX_X, BOX_Y, 0]} material={m.whiteTruckPaint} castShadow receiveShadow />
      {/* aluminium corner posts + top/bottom rails */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`cp${sx}${sz}`} position={[BOX_X + sx * (BOX_L / 2 - 0.03), BOX_Y, sz * (BOX_W / 2 - 0.03)]} material={m.steel}>
            <boxGeometry args={[0.09, BOX_H + 0.02, 0.09]} />
          </mesh>
        )),
      )}
      {[-1, 1].flatMap((sz) =>
        [BOX_Y + BOX_H / 2 - 0.03, BOX_Y - BOX_H / 2 + 0.05].map((y, k) => (
          <mesh key={`rl${sz}${k}`} position={[BOX_X, y, sz * (BOX_W / 2 - 0.02)]} material={k === 0 ? m.steel : m.darkSteel}>
            <boxGeometry args={[BOX_L, k === 0 ? 0.07 : 0.12, 0.07]} />
          </mesh>
        )),
      )}
      {/* livery: bold green band + gold stripe + logo, both sides */}
      {[-1, 1].map((s) => (
        <group key={`lv${s}`} position={[BOX_X, 0, s * 1.205]} rotation-y={s < 0 ? Math.PI : 0}>
          <mesh position={[0, 1.15, 0]}>
            <planeGeometry args={[BOX_L - 0.2, 0.5]} />
            <meshStandardMaterial color={brand.leaf} roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <mesh position={[0, 1.47, 0]}>
            <planeGeometry args={[BOX_L - 0.2, 0.1]} />
            <meshStandardMaterial color={brand.gold} roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          <mesh position={[0.4, 2.45, 0]}>
            <planeGeometry args={[2.3, 1.12]} />
            <meshStandardMaterial map={logo} transparent roughness={0.45} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        </group>
      ))}
      {/* reefer unit on the front of the box */}
      <RoundedBox args={[0.32, 0.85, 1.7]} radius={0.06} position={[BOX_X + BOX_L / 2 + 0.16, 3.0, 0]} material={m.whitePaint} />
      <mesh position={[BOX_X + BOX_L / 2 + 0.33, 3.0, 0]} rotation-y={Math.PI / 2} material={grilleMat}>
        <planeGeometry args={[1.4, 0.6]} />
      </mesh>
      {/* rear doors: rubber seal frame, hinges, twin locking bars */}
      <mesh position={[BOX_X - BOX_L / 2 - 0.01, BOX_Y, 0]} material={m.chassis}>
        <boxGeometry args={[0.03, BOX_H - 0.08, BOX_W - 0.08]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={`d${s}`} position={[BOX_X - BOX_L / 2 - 0.04, BOX_Y - 0.02, s * 1.17]} rotation-y={doorsOpen ? s * -1.45 : 0}>
          <mesh position={[0, 0, -s * 0.58]} material={m.whiteTruckPaint} castShadow>
            <boxGeometry args={[0.05, 2.5, 1.15]} />
          </mesh>
          {[-0.3, -0.75].map((dz) => (
            <mesh key={dz} position={[-0.04, 0, s * dz]} material={m.chrome}>
              <cylinderGeometry args={[0.02, 0.02, 2.4, 8]} />
            </mesh>
          ))}
          {[-0.95, -0.3, 0.3, 0.95].map((y) => (
            <mesh key={`hg${y}`} position={[-0.03, y, -s * 0.04]} material={m.darkSteel}>
              <boxGeometry args={[0.05, 0.12, 0.14]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* tail lights */}
      {[-1, 1].map((s) => (
        <mesh key={`tl${s}`} position={[BOX_X - BOX_L / 2 - 0.05, 0.85, s * 1.0]} material={m.redLight}>
          <boxGeometry args={[0.03, 0.14, 0.24]} />
        </mesh>
      ))}
    </group>
  );
}
