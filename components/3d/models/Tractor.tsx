"use client";

import { useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { Wheel } from "./Wheel";

type TractorProps = Omit<ThreeElements["group"], "ref"> & {
  /** returns distance travelled (world units) — drives wheel spin + body bounce */
  getDistance: () => number;
  withCultivator?: boolean;
};

const REAR_R = 0.86;
const FRONT_R = 0.52;

/**
 * Procedural farm tractor in the EMA logo livery (leaf-green body, charcoal
 * running gear, white/green "logo" rims). Faces +X.
 */
export function Tractor({ getDistance, withCultivator = true, ...props }: TractorProps) {
  const m = getMaterials();
  const rear = useRef<THREE.Group[]>([]);
  const front = useRef<THREE.Group[]>([]);
  const body = useRef<THREE.Group>(null);

  useFrame(() => {
    const d = getDistance();
    rear.current.forEach((w) => w && (w.rotation.z = -d / REAR_R));
    front.current.forEach((w) => w && (w.rotation.z = -d / FRONT_R));
    if (body.current) {
      body.current.position.y = Math.sin(d * 5.3) * 0.012 + Math.sin(d * 2.1) * 0.008;
      body.current.rotation.x = Math.sin(d * 1.7) * 0.006;
    }
  });

  return (
    <group {...props}>
      {/* running gear */}
      {[-1, 1].map((s, i) => (
        <Wheel
          key={`r${s}`}
          ref={(el) => {
            if (el) rear.current[i] = el;
          }}
          radius={REAR_R}
          width={0.5}
          position={[-0.95, REAR_R, s * 0.98]}
        />
      ))}
      {[-1, 1].map((s, i) => (
        <Wheel
          key={`f${s}`}
          ref={(el) => {
            if (el) front.current[i] = el;
          }}
          radius={FRONT_R}
          width={0.32}
          lugs={16}
          position={[1.45, FRONT_R, s * 0.78]}
        />
      ))}
      {/* axles */}
      <mesh position={[-0.95, REAR_R, 0]} rotation-x={Math.PI / 2} material={m.charcoal}>
        <cylinderGeometry args={[0.09, 0.09, 1.95, 12]} />
      </mesh>
      <mesh position={[1.45, FRONT_R, 0]} rotation-x={Math.PI / 2} material={m.charcoal}>
        <cylinderGeometry args={[0.07, 0.07, 1.5, 12]} />
      </mesh>

      <group ref={body}>
        {/* chassis rail */}
        <RoundedBox args={[3.2, 0.32, 0.62]} radius={0.06} position={[0.35, 0.78, 0]} material={m.charcoal} castShadow />
        {/* engine hood — the logo's long green bonnet */}
        <RoundedBox args={[2.15, 0.82, 0.92]} radius={0.16} smoothness={4} position={[0.98, 1.28, 0]} material={m.leafPaint} castShadow receiveShadow />
        {/* hood vents (logo slots) */}
        {[-1, 1].map((s) =>
          Array.from({ length: 6 }, (_, i) => (
            <RoundedBox
              key={`${s}-${i}`}
              args={[0.07, 0.26, 0.02]}
              radius={0.025}
              position={[0.55 + i * 0.17, 1.33, s * 0.465]}
              material={m.charcoal}
            />
          )),
        )}
        {/* grille + bumper + headlights */}
        <RoundedBox args={[0.12, 0.7, 0.84]} radius={0.05} position={[2.06, 1.24, 0]} material={m.charcoal} castShadow />
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[2.13, 1.02 + i * 0.11, 0]} material={m.chrome}>
            <boxGeometry args={[0.02, 0.03, 0.7]} />
          </mesh>
        ))}
        <RoundedBox args={[0.3, 0.22, 1.0]} radius={0.05} position={[2.15, 0.72, 0]} material={m.charcoal} castShadow />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[2.1, 1.5, s * 0.33]} rotation-z={-Math.PI / 2} material={m.headlight}>
            <cylinderGeometry args={[0.07, 0.08, 0.06, 16]} />
          </mesh>
        ))}

        {/* twin exhaust stacks (as in the logo) */}
        <mesh position={[1.6, 2.15, -0.22]} material={m.charcoal} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 1.0, 12]} />
        </mesh>
        <mesh position={[1.6, 2.67, -0.22]} material={m.charcoal}>
          <cylinderGeometry args={[0.08, 0.06, 0.06, 12]} />
        </mesh>
        <mesh position={[1.82, 1.98, 0.2]} material={m.charcoal} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.62, 12]} />
        </mesh>

        {/* rear fenders */}
        {/* open half-cylinder around the wheel axis (theta ≈ π is the top after rotating) */}
        {[-1, 1].map((s) => (
          <mesh
            key={`fend${s}`}
            position={[-0.95, REAR_R, s * 0.98]}
            rotation={[Math.PI / 2, 0, 0]}
            material={m.leafPaint}
            castShadow
          >
            <cylinderGeometry
              args={[REAR_R + 0.12, REAR_R + 0.12, 0.58, 36, 1, true, Math.PI * 0.58, Math.PI * 0.84]}
            />
          </mesh>
        ))}

        {/* cab lower body */}
        <RoundedBox args={[1.35, 0.55, 1.3]} radius={0.1} position={[-0.95, 1.4, 0]} material={m.leafPaint} castShadow />
        {/* cab posts */}
        {[
          [-0.3, -0.62],
          [-0.3, 0.62],
          [-1.6, -0.62],
          [-1.6, 0.62],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 2.2, z]} material={m.charcoal} castShadow>
            <boxGeometry args={[0.07, 1.25, 0.07]} />
          </mesh>
        ))}
        {/* glass */}
        <mesh position={[-0.95, 2.2, 0.62]} material={m.glass}>
          <boxGeometry args={[1.25, 1.18, 0.02]} />
        </mesh>
        <mesh position={[-0.95, 2.2, -0.62]} material={m.glass}>
          <boxGeometry args={[1.25, 1.18, 0.02]} />
        </mesh>
        <mesh position={[-0.3, 2.2, 0]} material={m.glass}>
          <boxGeometry args={[0.02, 1.18, 1.18]} />
        </mesh>
        <mesh position={[-1.6, 2.2, 0]} material={m.glass}>
          <boxGeometry args={[0.02, 1.18, 1.18]} />
        </mesh>
        {/* cab interior: seat + steering wheel */}
        <RoundedBox args={[0.42, 0.5, 0.48]} radius={0.06} position={[-1.15, 1.88, 0]} material={m.seat} />
        <mesh position={[-0.55, 2.05, 0]} rotation={[0, 0, -0.9]} material={m.charcoal}>
          <torusGeometry args={[0.17, 0.02, 8, 24]} />
        </mesh>
        {/* roof — green with white top, like the logo */}
        <RoundedBox args={[1.62, 0.12, 1.52]} radius={0.05} position={[-0.95, 2.86, 0]} material={m.leafPaint} castShadow />
        <RoundedBox args={[1.5, 0.06, 1.4]} radius={0.03} position={[-0.95, 2.95, 0]} material={m.whitePaint} castShadow />
        {/* beacon */}
        <mesh position={[-0.95, 3.03, 0.45]} material={m.goldPaint}>
          <cylinderGeometry args={[0.06, 0.07, 0.1, 12]} />
        </mesh>
        {/* rear lights */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[-1.65, 1.45, s * 0.55]} material={m.redLight}>
            <boxGeometry args={[0.03, 0.08, 0.12]} />
          </mesh>
        ))}
        {/* step */}
        <mesh position={[-0.6, 0.95, 0.72]} material={m.charcoal}>
          <boxGeometry args={[0.35, 0.03, 0.18]} />
        </mesh>
      </group>

      {withCultivator && (
        <group position={[-2.35, 0, 0]}>
          {/* three-point hitch + toolbar */}
          <mesh position={[0.45, 0.62, 0]} rotation-z={0.35} material={m.charcoal}>
            <boxGeometry args={[0.9, 0.08, 0.08]} />
          </mesh>
          <mesh position={[0, 0.48, 0]} material={m.leafDarkPaint} castShadow>
            <boxGeometry args={[0.18, 0.16, 2.3]} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => (
            <group key={i} position={[0, 0.25, -1.05 + i * 0.35]}>
              <mesh rotation-z={0.25} material={m.darkSteel} castShadow>
                <boxGeometry args={[0.05, 0.5, 0.05]} />
              </mesh>
              <mesh position={[-0.08, -0.25, 0]} rotation-z={0.9} material={m.steel}>
                <boxGeometry args={[0.16, 0.03, 0.08]} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
