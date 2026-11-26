"use client";

import { useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { getMaterials } from "./materials";
import { Wheel } from "./Wheel";

type TractorProps = Omit<ThreeElements["group"], "ref"> & {
  /** returns distance travelled (world units) — drives wheel spin + body bounce */
  getDistance: () => number;
  withCultivator?: boolean;
  /** clean paint (no mud) for showcase use */
  clean?: boolean;
};

const REAR_R = 0.95;
const FRONT_R = 0.62;
const REAR_X = -1.05;
const FRONT_X = 1.7;

/** Side profile of the bonnet (x forward, y up), extruded across the width. */
function bonnetGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0.98);
  s.lineTo(2.25, 0.98);
  s.quadraticCurveTo(2.5, 1.0, 2.52, 1.22);
  s.lineTo(2.5, 1.52);
  s.quadraticCurveTo(2.46, 1.66, 2.2, 1.7);
  s.lineTo(0.2, 1.86);
  s.quadraticCurveTo(-0.05, 1.88, -0.05, 1.7);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.98, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -0.49);
  g.computeVertexNormals();
  return g;
}

/**
 * Procedural modern farm tractor in EMA livery: bold green body, gold wheels,
 * glass four-post cab, working mud on the lower body. Faces +X. ~4.6 m long.
 */
export function Tractor({ getDistance, withCultivator = true, clean = false, ...props }: TractorProps) {
  const m = getMaterials();
  const paint = clean ? m.bodyPaintClean : m.bodyPaint;
  const rear = useRef<THREE.Group[]>([]);
  const front = useRef<THREE.Group[]>([]);
  const body = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.Mesh>(null);
  const bonnet = useMemo(() => bonnetGeometry(), []);
  const logo = useTexture("/brand/logo-sm.png");
  logo.colorSpace = THREE.SRGBColorSpace;

  useFrame((state) => {
    const d = getDistance();
    // index 0 = left wheel, mirrored (rotation-y π) so its spin sign flips
    rear.current.forEach((w, i) => w && (w.rotation.z = ((i === 0 ? 1 : -1) * d) / REAR_R));
    front.current.forEach((w, i) => w && (w.rotation.z = ((i === 0 ? 1 : -1) * d) / FRONT_R));
    if (body.current) {
      body.current.position.y = Math.sin(d * 5.3) * 0.01 + Math.sin(d * 2.1) * 0.008;
      body.current.rotation.x = Math.sin(d * 1.7) * 0.005;
    }
    if (beacon.current) beacon.current.rotation.y = state.clock.elapsedTime * 6;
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
          width={0.58}
          lugs={26}
          position={[REAR_X, REAR_R, s * 1.0]}
          rotation-y={s < 0 ? Math.PI : 0}
        />
      ))}
      {[-1, 1].map((s, i) => (
        <Wheel
          key={`f${s}`}
          ref={(el) => {
            if (el) front.current[i] = el;
          }}
          radius={FRONT_R}
          width={0.4}
          lugs={20}
          position={[FRONT_X, FRONT_R, s * 0.86]}
          rotation-y={s < 0 ? Math.PI : 0}
        />
      ))}
      <mesh position={[REAR_X, REAR_R, 0]} rotation-x={Math.PI / 2} material={m.chassis}>
        <cylinderGeometry args={[0.11, 0.11, 1.75, 14]} />
      </mesh>
      <mesh position={[FRONT_X, FRONT_R, 0]} rotation-x={Math.PI / 2} material={m.chassis}>
        <cylinderGeometry args={[0.09, 0.09, 1.5, 14]} />
      </mesh>

      <group ref={body}>
        {/* engine block / chassis */}
        <RoundedBox args={[3.1, 0.5, 0.74]} radius={0.06} position={[0.75, 0.78, 0]} material={m.chassis} castShadow />
        <RoundedBox args={[1.2, 0.42, 0.9]} radius={0.05} position={[1.55, 0.62, 0]} material={m.chassis} castShadow />
        {/* bonnet */}
        <mesh geometry={bonnet} material={paint} castShadow receiveShadow />
        {/* bonnet side vents */}
        {[-1, 1].map((s) =>
          Array.from({ length: 7 }, (_, i) => (
            <mesh key={`${s}-${i}`} position={[1.2 + i * 0.14, 1.36, s * 0.565]} material={m.chassis}>
              <boxGeometry args={[0.06, 0.32, 0.015]} />
            </mesh>
          )),
        )}
        {/* EMA logo decals on bonnet sides */}
        {[-1, 1].map((s) => (
          <mesh key={`logo${s}`} position={[0.55, 1.42, s * 0.567]} rotation-y={s < 0 ? Math.PI : 0}>
            <planeGeometry args={[0.72, 0.35]} />
            <meshStandardMaterial map={logo} transparent roughness={0.3} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        ))}
        {/* grille + headlights */}
        <mesh position={[2.565, 1.27, 0]} material={m.chassis}>
          <boxGeometry args={[0.04, 0.48, 0.8]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[2.59, 1.07 + i * 0.08, 0]} material={m.darkSteel}>
            <boxGeometry args={[0.02, 0.025, 0.76]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={`hl${s}`} position={[2.58, 1.6, s * 0.32]}>
            <mesh rotation-z={-Math.PI / 2} material={m.chrome}>
              <cylinderGeometry args={[0.085, 0.085, 0.04, 20]} />
            </mesh>
            <mesh position-x={0.022} rotation-z={-Math.PI / 2} material={m.headlight}>
              <cylinderGeometry args={[0.068, 0.068, 0.01, 20]} />
            </mesh>
          </group>
        ))}
        {/* front ballast weights */}
        {Array.from({ length: 6 }, (_, i) => (
          <RoundedBox key={`w${i}`} args={[0.36, 0.42, 0.12]} radius={0.03} position={[2.82, 0.72, -0.36 + i * 0.145]} material={m.chassis} castShadow />
        ))}
        <RoundedBox args={[0.2, 0.18, 0.92]} radius={0.04} position={[2.72, 0.98, 0]} material={paint} />
        {/* front mudguards */}
        {[-1, 1].map((s) => (
          <mesh key={`fg${s}`} position={[FRONT_X, FRONT_R + 0.05, s * 0.86]} rotation={[Math.PI / 2, 0, 0]} material={paint} castShadow>
            <cylinderGeometry args={[FRONT_R + 0.1, FRONT_R + 0.1, 0.42, 28, 1, true, Math.PI * 0.62, Math.PI * 0.7]} />
          </mesh>
        ))}

        {/* exhaust with rain cap */}
        <mesh position={[0.08, 2.35, 0.42]} material={m.charcoal} castShadow>
          <cylinderGeometry args={[0.065, 0.075, 1.3, 14]} />
        </mesh>
        <mesh position={[0.08, 2.15, 0.42]} material={m.chrome}>
          <cylinderGeometry args={[0.085, 0.085, 0.4, 14]} />
        </mesh>
        <mesh position={[0.11, 3.02, 0.42]} rotation-z={-0.5} material={m.charcoal}>
          <cylinderGeometry args={[0.075, 0.075, 0.02, 14]} />
        </mesh>

        {/* rear fenders, joined to the cab */}
        {[-1, 1].map((s) => (
          <group key={`rf${s}`}>
            <mesh position={[REAR_X, REAR_R, s * 1.0]} rotation={[Math.PI / 2, 0, 0]} material={paint} castShadow>
              <cylinderGeometry args={[REAR_R + 0.13, REAR_R + 0.13, 0.64, 40, 1, true, Math.PI * 0.6, Math.PI * 0.85]} />
            </mesh>
            <mesh position={[REAR_X - 0.75, 1.5, s * 1.25]} material={m.amber}>
              <boxGeometry args={[0.08, 0.06, 0.12]} />
            </mesh>
          </group>
        ))}

        {/* cab base + fuel tank + steps */}
        <RoundedBox args={[1.65, 0.36, 1.4]} radius={0.06} position={[-1.0, 1.32, 0]} material={paint} castShadow />
        <RoundedBox args={[0.7, 0.5, 0.28]} radius={0.1} position={[-0.25, 0.95, -0.62]} material={paint} castShadow />
        {Array.from({ length: 3 }, (_, i) => (
          <mesh key={`st${i}`} position={[-0.3, 0.45 + i * 0.3, 0.78]} material={m.darkSteel}>
            <boxGeometry args={[0.38, 0.03, 0.2]} />
          </mesh>
        ))}
        <mesh position={[-0.11, 0.75, 0.78]} material={m.chassis}>
          <boxGeometry args={[0.03, 0.75, 0.2]} />
        </mesh>

        {/* cab frame */}
        {[
          [-0.22, -0.66],
          [-0.22, 0.66],
          [-1.78, -0.66],
          [-1.78, 0.66],
        ].map(([x, z], i) => (
          <mesh key={`p${i}`} position={[x, 2.28, z]} material={m.chassis} castShadow>
            <boxGeometry args={[0.07, 1.62, 0.07]} />
          </mesh>
        ))}
        {/* glass (front slightly raked) */}
        <mesh position={[-0.2, 2.28, 0]} rotation-z={0.06} material={m.glass}>
          <boxGeometry args={[0.02, 1.58, 1.28]} />
        </mesh>
        <mesh position={[-1.78, 2.28, 0]} material={m.glass}>
          <boxGeometry args={[0.02, 1.58, 1.28]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`sg${s}`} position={[-1.0, 2.28, s * 0.66]} material={m.glass}>
            <boxGeometry args={[1.52, 1.58, 0.02]} />
          </mesh>
        ))}
        {/* door handle + window seal line */}
        <mesh position={[-0.55, 2.0, 0.675]} material={m.chrome}>
          <boxGeometry args={[0.12, 0.025, 0.02]} />
        </mesh>
        <mesh position={[-1.0, 1.52, 0.67]} material={m.chassis}>
          <boxGeometry args={[1.56, 0.04, 0.02]} />
        </mesh>
        {/* interior */}
        <RoundedBox args={[0.5, 0.55, 0.52]} radius={0.08} position={[-1.25, 1.85, 0]} material={m.seat} />
        <RoundedBox args={[0.12, 0.6, 0.5]} radius={0.05} position={[-1.5, 2.2, 0]} material={m.seat} />
        <mesh position={[-0.62, 2.12, 0]} rotation={[0, 0, -0.85]} material={m.charcoal}>
          <torusGeometry args={[0.19, 0.022, 8, 28]} />
        </mesh>
        <mesh position={[-0.42, 1.78, 0]} rotation-z={-0.6} material={m.charcoal}>
          <boxGeometry args={[0.1, 0.5, 0.42]} />
        </mesh>
        {/* roof */}
        <RoundedBox args={[1.95, 0.2, 1.62]} radius={0.08} smoothness={4} position={[-1.0, 3.16, 0]} material={m.whitePaint} castShadow />
        <RoundedBox args={[1.88, 0.06, 1.55]} radius={0.03} position={[-1.0, 3.03, 0]} material={paint} />
        {/* roof work lights + beacon */}
        {[-0.5, -0.2, 0.2, 0.5].map((z) => (
          <mesh key={`wl${z}`} position={[-0.04, 3.13, z]} material={m.headlight}>
            <boxGeometry args={[0.05, 0.08, 0.14]} />
          </mesh>
        ))}
        <mesh ref={beacon} position={[-1.4, 3.33, 0.55]} material={m.amber}>
          <cylinderGeometry args={[0.07, 0.08, 0.14, 10]} />
        </mesh>
        {/* mirrors */}
        {[-1, 1].map((s) => (
          <group key={`mr${s}`} position={[-0.25, 2.75, s * 0.7]}>
            <mesh position={[0, 0, s * 0.2]} rotation-x={s * 0.4} material={m.chassis}>
              <boxGeometry args={[0.03, 0.03, 0.42]} />
            </mesh>
            <RoundedBox args={[0.06, 0.28, 0.18]} radius={0.02} position={[0, -0.05, s * 0.43]} material={m.chassis} />
          </group>
        ))}
        {/* rear lights */}
        {[-1, 1].map((s) => (
          <mesh key={`rl${s}`} position={[-1.85, 1.4, s * 0.55]} material={m.redLight}>
            <boxGeometry args={[0.03, 0.1, 0.16]} />
          </mesh>
        ))}
        {/* three-point hitch */}
        <mesh position={[-2.0, 0.85, 0]} material={m.chassis}>
          <boxGeometry args={[0.3, 0.25, 0.5]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`la${s}`} position={[-2.25, 0.55, s * 0.36]} rotation-z={0.35} material={m.charcoal}>
            <boxGeometry args={[0.7, 0.07, 0.07]} />
          </mesh>
        ))}
      </group>

      {withCultivator && (
        <group position={[-2.75, 0, 0]}>
          <mesh position={[0.25, 0.75, 0]} rotation-z={0.4} material={m.charcoal}>
            <boxGeometry args={[0.8, 0.08, 0.08]} />
          </mesh>
          <mesh position={[0, 0.55, 0]} material={m.goldPaint} castShadow>
            <boxGeometry args={[0.2, 0.2, 2.6]} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <group key={i} position={[0, 0.3, -1.2 + i * 0.34]}>
              <mesh rotation-z={0.25} material={m.darkSteel} castShadow>
                <boxGeometry args={[0.05, 0.55, 0.05]} />
              </mesh>
              <mesh position={[-0.09, -0.27, 0]} rotation-z={0.9} material={m.steel}>
                <boxGeometry args={[0.18, 0.03, 0.09]} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
