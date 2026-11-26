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

/* ---------- bonnet: lofted, tapering, crowned, with a rounded nose ---------- */
const BONNET_X0 = -0.05;
const BONNET_X1 = 2.55;
const NOSE = 0.36; // length of the rounded nose
const BONNET_BOTTOM = 0.98;
/** half-width of the bonnet at x (tapers toward the nose, as on real tractors) */
const bonnetHalfW = (x: number) => 0.56 - (0.1 * Math.max(0, x)) / 2.2;
const bonnetTop = (x: number) => 1.86 - (0.16 * THREE.MathUtils.clamp(x, 0, 2.2)) / 2.2;
/** inset of the nose rounding at x (quarter circle) */
const noseInset = (x: number) => {
  const t = THREE.MathUtils.clamp((x - (BONNET_X1 - NOSE)) / NOSE, 0, 1);
  return NOSE * (1 - Math.sqrt(1 - t * t));
};
/** surface point on the bonnet side at (x, y) — used to stick decals onto it */
/** yaw of the bonnet side panels caused by the taper */
const TAPER = Math.atan(0.1 / 2.2);
export const bonnetSide =(x: number) => bonnetHalfW(x) - noseInset(x) * 0.5;

function bonnetGeometry() {
  const STATIONS = 40;
  const pos: number[] = [];
  const idx: number[] = [];
  const ring = (x: number) => {
    const d = noseInset(x);
    const w = bonnetHalfW(x) - d * 0.5;
    const top = bonnetTop(x) - d * 0.6;
    const bot = BONNET_BOTTOM + d * 0.05;
    const rt = Math.min(0.2, (top - bot) * 0.45); // big radius on the top shoulders
    const rb = 0.035;
    // rounded rectangle, parametrised by perimeter: start bottom-centre, go +z side, top, -z side
    const pts: [number, number][] = [];
    const corner = (cy: number, cz: number, r: number, a0: number, a1: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        pts.push([cy + Math.sin(a) * r, cz + Math.cos(a) * r]);
      }
    };
    // angle a: y = cy + sin(a)·r, z = cz + cos(a)·r
    corner(bot + rb, w - rb, rb, -Math.PI / 2, 0, 3); // bottom +z
    corner(top - rt, w - rt, rt, 0, Math.PI / 2, 12); // top +z shoulder
    // crown across the top
    for (let i = 1; i < 4; i++) {
      const z = w - rt - ((2 * (w - rt)) * i) / 4;
      pts.push([top + 0.025 * (1 - (z / (w - rt)) ** 2), z]);
    }
    corner(top - rt, -(w - rt), rt, Math.PI / 2, Math.PI, 12); // top -z shoulder
    corner(bot + rb, -(w - rb), rb, Math.PI, Math.PI * 1.5, 3); // bottom -z
    return pts.map(([y, z]) => [x, y, z] as const);
  };
  const rings: (readonly [number, number, number])[][] = [];
  for (let s = 0; s <= STATIONS; s++) {
    // denser stations on the nose
    const t = s / STATIONS;
    const x = t < 0.7 ? BONNET_X0 + (t / 0.7) * (BONNET_X1 - NOSE - BONNET_X0) : BONNET_X1 - NOSE + ((t - 0.7) / 0.3) * NOSE;
    rings.push(ring(x));
  }
  const n = rings[0].length;
  rings.forEach((r) => r.forEach((p) => pos.push(p[0], p[1], p[2])));
  for (let s = 0; s < STATIONS; s++)
    for (let i = 0; i < n - 1; i++) {
      const a = s * n + i;
      const b = (s + 1) * n + i;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  // close the bottom seam between the last and first perimeter points
  for (let s = 0; s < STATIONS; s++) {
    const a = s * n + (n - 1);
    const b = (s + 1) * n + (n - 1);
    const a0 = s * n;
    const b0 = (s + 1) * n;
    idx.push(a, b, a0, b, b0, a0);
  }
  // front cap (fan) + back cap
  for (const [s, flip] of [
    [STATIONS, true],
    [0, false],
  ] as const) {
    const r = rings[s];
    const cy = r.reduce((acc, p) => acc + p[1], 0) / n;
    const c = pos.length / 3;
    pos.push(r[0][0], cy, 0);
    for (let i = 0; i < n; i++) {
      const a = s * n + i;
      const b = s * n + ((i + 1) % n);
      if (flip) idx.push(c, b, a);
      else idx.push(c, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Solid mudguard: an arc band with real thickness, extruded across the tyre width. */
function fenderGeometry(r: number, thick: number, width: number, a0: number, a1: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r + thick, a0, a1, false);
  s.absarc(0, 0, r, a1, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 40 });
  g.translate(0, 0, -(width - 0.04) / 2);
  g.computeVertexNormals();
  return g;
}

/** Honeycomb grille texture (painted once on a canvas). */
let grilleTex: THREE.CanvasTexture | null = null;
function getGrilleTexture() {
  if (grilleTex) return grilleTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0b0b";
  g.fillRect(0, 0, 256, 256);
  const R = 9;
  for (let row = 0; row < 20; row++)
    for (let col = 0; col < 18; col++) {
      const x = col * R * 1.75 + (row % 2) * R * 0.875;
      const y = row * R * 1.5;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        g.lineTo(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78);
      }
      g.closePath();
      g.fillStyle = "#020202";
      g.fill();
      g.strokeStyle = "#3a3a3a";
      g.lineWidth = 2;
      g.stroke();
    }
  grilleTex = new THREE.CanvasTexture(c);
  grilleTex.colorSpace = THREE.SRGBColorSpace;
  grilleTex.wrapS = grilleTex.wrapT = THREE.RepeatWrapping;
  return grilleTex;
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
  const rearFender = useMemo(() => fenderGeometry(REAR_R + 0.07, 0.07, 0.68, 0.22, 2.75), []);
  const frontFender = useMemo(() => fenderGeometry(FRONT_R + 0.07, 0.05, 0.44, 0.45, 2.45), []);
  const grilleMat = useMemo(() => {
    const t = getGrilleTexture().clone();
    t.repeat.set(2, 1);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
  }, []);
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
        {/* bonnet side mesh panels (air intake) — follow the taper of the bonnet */}
        {[-1, 1].map((s) => (
          <mesh
            key={`vent${s}`}
            position={[1.62, 1.33, s * (bonnetSide(1.62) + 0.004)]}
            rotation-y={(s < 0 ? Math.PI : 0) + s * TAPER}
            material={grilleMat}
          >
            <planeGeometry args={[0.95, 0.3]} />
          </mesh>
        ))}
        {/* dark lower skirt along the bonnet (panel break between paint and engine) */}
        {[-1, 1].map((s) => (
          <mesh key={`sk${s}`} position={[1.15, 1.03, s * (bonnetSide(1.15) + 0.003)]} rotation-y={(s < 0 ? Math.PI : 0) + s * TAPER} material={m.chassis}>
            <planeGeometry args={[2.3, 0.07]} />
          </mesh>
        ))}
        {/* gold pin-stripe on the shoulder */}
        {[-1, 1].map((s) => (
          <mesh key={`ps${s}`} position={[1.0, 1.5, s * (bonnetSide(1.0) + 0.004)]} rotation-y={(s < 0 ? Math.PI : 0) + s * TAPER} rotation-z={-0.04 * s} material={m.goldPaintClean}>
            <planeGeometry args={[1.8, 0.025]} />
          </mesh>
        ))}
        {/* EMA logo decals on bonnet sides */}
        {[-1, 1].map((s) => (
          <mesh key={`logo${s}`} position={[0.5, 1.3, s * (bonnetSide(0.5) + 0.005)]} rotation-y={(s < 0 ? Math.PI : 0) + s * TAPER}>
            <planeGeometry args={[0.66, 0.32]} />
            <meshStandardMaterial map={logo} transparent roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
        ))}
        {/* nose: honeycomb grille + slim LED headlights + badge */}
        <mesh position={[BONNET_X1 + 0.004, 1.19, 0]} rotation-y={Math.PI / 2} material={grilleMat}>
          <planeGeometry args={[0.46, 0.3]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={`hl${s}`} position={[BONNET_X1 + 0.006, 1.42, s * 0.16]}>
            <RoundedBox args={[0.02, 0.075, 0.17]} radius={0.008} material={m.chrome} />
            <mesh position-x={0.011} rotation-y={Math.PI / 2} material={m.headlight}>
              <planeGeometry args={[0.15, 0.05]} />
            </mesh>
          </group>
        ))}
        {/* front ballast weights */}
        {Array.from({ length: 6 }, (_, i) => (
          <RoundedBox key={`w${i}`} args={[0.36, 0.42, 0.12]} radius={0.03} position={[2.82, 0.72, -0.36 + i * 0.145]} material={m.chassis} castShadow />
        ))}
        <RoundedBox args={[0.2, 0.18, 0.92]} radius={0.04} position={[2.72, 0.98, 0]} material={paint} />
        {/* front mudguards (solid, with thickness) */}
        {[-1, 1].map((s) => (
          <mesh key={`fg${s}`} geometry={frontFender} position={[FRONT_X, FRONT_R, s * 0.86]} material={paint} castShadow />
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
            <mesh geometry={rearFender} position={[REAR_X, REAR_R, s * 1.0]} material={paint} castShadow receiveShadow />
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
