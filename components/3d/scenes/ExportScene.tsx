"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Airliner } from "../models/Airliner";
import { CargoShip } from "../models/CargoShip";
import { isLand } from "../landmask";
import { latLonToVec3, smoothstep, STAGE_X } from "../utils";
import { stageWeight, stagePos } from "../story-store";
import { brand } from "@/lib/brand";
import { Emitter, type EmitterConfig } from "../Particles";

const TRAIL: EmitterConfig = {
  count: 120,
  color: "#ffffff",
  size: 1.6,
  life: [1.2, 2.2],
  spread: [0.1, 0.06, 0.6],
  velocity: [-2.5, 0.05, 0],
  velocityJitter: [0.3, 0.05, 0.1],
  opacity: 0.35,
  grow: 3,
};

const R = 3.4;
const ORIGIN = { lat: -6.8, lon: 39.28 }; // Dar es Salaam port
const EXPORTS = [
  { name: "Rotterdam", lat: 51.9, lon: 4.5 },
  { name: "London", lat: 51.5, lon: -0.1 },
  { name: "Dubai", lat: 25.2, lon: 55.3 },
  { name: "Mumbai", lat: 19.0, lon: 72.8 },
  { name: "Shanghai", lat: 31.2, lon: 121.5 },
  { name: "New York", lat: 40.7, lon: -74.0 },
];
const IMPORTS = [
  { name: "Guangzhou", lat: 23.1, lon: 113.3 },
  { name: "Chennai", lat: 13.1, lon: 80.3 },
];

/** Great-circle arc lifted off the globe surface. */
function arcCurve(a: { lat: number; lon: number }, b: { lat: number; lon: number }, lift = 0.22) {
  const va = latLonToVec3(a.lat, a.lon, 1);
  const vb = latLonToVec3(b.lat, b.lon, 1);
  const angle = va.angleTo(vb);
  const pts: THREE.Vector3[] = [];
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3().crossVectors(va, vb).normalize();
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    q.setFromAxisAngle(axis, angle * t);
    const p = va.clone().applyQuaternion(q);
    const h = 1 + Math.sin(Math.PI * t) * (0.06 + lift * (angle / Math.PI));
    pts.push(p.multiplyScalar(R * h));
  }
  return new THREE.CatmullRomCurve3(pts);
}

const arcVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const arcFragment = /* glsl */ `
uniform float uTime; uniform float uReveal; uniform vec3 uColor; uniform float uDir; uniform float uPhase;
varying vec2 vUv;
void main(){
  float x = uDir > 0.0 ? vUv.x : 1.0 - vUv.x;
  if (x > uReveal) discard;
  float pulse = fract(x * 1.6 - uTime * 0.35 + uPhase);
  float glow = smoothstep(0.82, 1.0, pulse);
  float a = 0.55 + glow * 0.45;
  gl_FragColor = vec4(uColor * (1.0 + glow * 1.6), a);
  #include <colorspace_fragment>
}`;

/**
 * Scene 4 — EXPORTING (& importing). A soft dotted globe built from a real land
 * mask, Tanzania glowing gold, animated trade routes, a jet on the main lane and
 * a container ship crossing the Indian Ocean.
 */
export default function ExportScene({ density = 1 }: { density?: number }) {
  const globe = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Group>(null);
  const ship = useRef<THREE.Group>(null);
  const bigJet = useRef<THREE.Group>(null);
  const trailPos = useRef<[number, number, number]>([-30, 9, 3]);
  const pulse = useRef<THREE.Mesh>(null);
  const dots = useRef<THREE.InstancedMesh>(null);

  const step = density >= 1 ? 1.5 : 2.1;
  const dotData = useMemo(() => {
    const list: { p: THREE.Vector3; tz: boolean }[] = [];
    for (let lat = -58; lat <= 78; lat += step) {
      const lonStep = step / Math.max(0.25, Math.cos(THREE.MathUtils.degToRad(lat)));
      for (let lon = -180; lon < 180; lon += lonStep) {
        if (!isLand(lat, lon)) continue;
        const tz = lat < -0.9 && lat > -11.7 && lon > 29.4 && lon < 40.4;
        list.push({ p: latLonToVec3(lat, lon, R * 1.003), tz });
      }
    }
    return list;
  }, [step]);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    dotData.forEach((d, i) => {
      o.position.copy(d.p);
      o.lookAt(d.p.clone().multiplyScalar(2));
      o.scale.setScalar(d.tz ? 1.35 : 1);
      o.updateMatrix();
      dots.current!.setMatrixAt(i, o.matrix);
      dots.current!.setColorAt(i, c.set(d.tz ? brand.gold : brand.leafDark));
    });
    dots.current!.instanceMatrix.needsUpdate = true;
    if (dots.current!.instanceColor) dots.current!.instanceColor.needsUpdate = true;
  }, [dotData]);

  const routes = useMemo(() => {
    const make = (dest: { lat: number; lon: number }, inbound: boolean, i: number) => {
      const curve = arcCurve(ORIGIN, dest);
      const geo = new THREE.TubeGeometry(curve, 64, inbound ? 0.018 : 0.022, 6, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: arcVertex,
        fragmentShader: arcFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uReveal: { value: 0 },
          uColor: { value: new THREE.Color(inbound ? brand.leaf : brand.gold) },
          uDir: { value: inbound ? -1 : 1 },
          uPhase: { value: i * 0.17 },
        },
      });
      return { curve, geo, mat, inbound, end: latLonToVec3(dest.lat, dest.lon, R * 1.005) };
    };
    return [...EXPORTS.map((d, i) => make(d, false, i)), ...IMPORTS.map((d, i) => make(d, true, i + 6))];
  }, []);

  const shipRoute = useMemo(() => {
    const a = latLonToVec3(ORIGIN.lat, ORIGIN.lon + 1.5, 1);
    const b = latLonToVec3(16, 68, 1); // off Mumbai
    return { a, b, axis: new THREE.Vector3().crossVectors(a, b).normalize(), angle: a.angleTo(b) };
  }, []);

  const tmp = useMemo(
    () => ({ p: new THREE.Vector3(), n: new THREE.Vector3(), t: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), side: new THREE.Vector3() }),
    [],
  );

  useFrame((state) => {
    const w = stageWeight(3);
    if (w <= 0) return;
    const time = state.clock.elapsedTime;
    // reveal routes as the stage arrives
    const reveal = smoothstep(2.25, 2.95, stagePos());
    routes.forEach((r) => {
      r.mat.uniforms.uTime.value = time;
      r.mat.uniforms.uReveal.value = reveal;
    });
    if (globe.current) globe.current.rotation.y = -2.45 + Math.sin(time * 0.12) * 0.18 + (stagePos() - 3) * 0.35;

    // jet on the Rotterdam lane
    if (plane.current) {
      const curve = routes[0].curve;
      const u = (time * 0.07) % 1;
      curve.getPointAt(u, tmp.p);
      curve.getTangentAt(u, tmp.t);
      tmp.n.copy(tmp.p).normalize();
      tmp.n.addScaledVector(tmp.t, -tmp.n.dot(tmp.t)).normalize(); // orthonormalise
      tmp.side.crossVectors(tmp.t, tmp.n).normalize();
      tmp.m.makeBasis(tmp.t, tmp.n, tmp.side);
      plane.current.position.copy(tmp.p);
      plane.current.quaternion.setFromRotationMatrix(tmp.m);
      const s = Math.min(1, u * 12, (1 - u) * 12) * 0.11;
      plane.current.scale.setScalar(s);
    }
    // ship across the Indian Ocean
    if (ship.current) {
      const u = (time * 0.035) % 1;
      tmp.q.setFromAxisAngle(shipRoute.axis, shipRoute.angle * u);
      tmp.n.copy(shipRoute.a).applyQuaternion(tmp.q);
      tmp.p.copy(tmp.n).multiplyScalar(R * 1.004);
      tmp.t.crossVectors(shipRoute.axis, tmp.n).normalize();
      tmp.side.crossVectors(tmp.t, tmp.n).normalize();
      tmp.m.makeBasis(tmp.t, tmp.n, tmp.side);
      ship.current.position.copy(tmp.p);
      ship.current.quaternion.setFromRotationMatrix(tmp.m);
      ship.current.scale.setScalar(Math.min(1, u * 10, (1 - u) * 10) * 0.09);
    }
    // big EMA cargo jet sweeping across the foreground, climbing out
    if (bigJet.current) {
      const u = (time * 0.075) % 1;
      const x = -26 + u * 52;
      bigJet.current.position.set(x, 9.2 + u * 3.2 + Math.sin(u * Math.PI) * 0.6, 3.5 - u * 4);
      bigJet.current.rotation.set(-0.12, -0.08, 0.13);
      trailPos.current = [x - 3.4, 9.0 + u * 3.2, 3.5 - u * 4];
    }
    if (pulse.current) {
      const k = (time * 0.6) % 1;
      pulse.current.scale.setScalar(0.12 + k * 0.55);
      (pulse.current.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
    }
  });

  const tz = latLonToVec3(ORIGIN.lat, ORIGIN.lon, R * 1.01);

  return (
    <group position={[STAGE_X[3], 0, 0]}>
      <group position={[0, 5.4, -2]} rotation-x={0.32}>
        <group ref={globe}>
          <mesh castShadow>
            <sphereGeometry args={[R, 64, 48]} />
            <meshPhysicalMaterial color="#f6f8f1" roughness={0.35} clearcoat={1} clearcoatRoughness={0.15} />
          </mesh>
          <Atmosphere />
          <instancedMesh ref={dots} args={[undefined, undefined, dotData.length]}>
            <circleGeometry args={[0.03, 6]} />
            <meshStandardMaterial roughness={0.5} />
          </instancedMesh>
          {/* Tanzania marker */}
          <group position={tz} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tz.clone().normalize())}>
            <mesh position-y={0.12}>
              <sphereGeometry args={[0.07, 16, 16]} />
              <meshStandardMaterial color={brand.gold} emissive={brand.gold} emissiveIntensity={1.6} />
            </mesh>
            <mesh ref={pulse} rotation-x={-Math.PI / 2}>
              <ringGeometry args={[0.8, 1, 40]} />
              <meshBasicMaterial color={brand.gold} transparent depthWrite={false} toneMapped={false} />
            </mesh>
          </group>
          {routes.map((r, i) => (
            <group key={i}>
              <mesh geometry={r.geo} material={r.mat} />
              <mesh position={r.end}>
                <sphereGeometry args={[0.045, 10, 10]} />
                <meshStandardMaterial
                  color={r.inbound ? brand.leaf : brand.gold}
                  emissive={r.inbound ? brand.leaf : brand.gold}
                  emissiveIntensity={1}
                />
              </mesh>
            </group>
          ))}
          <group ref={plane}>
            <Airliner />
          </group>
          <group ref={ship}>
            <CargoShip />
          </group>
        </group>
      </group>
      {/* no ground shadow: at this altitude it would read as a dark blob on the savanna */}
      <group
        ref={(g) => {
          bigJet.current = g;
          g?.traverse((o) => (o.castShadow = false));
        }}
        scale={1.3}
      >
        <Airliner />
      </group>
      <Emitter config={TRAIL} position={() => trailPos.current} />
    </group>
  );
}

function Atmosphere() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(brand.leafLight) } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV;
          void main(){
            vec4 mv = modelViewMatrix * vec4(position,1.0);
            vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
          void main(){
            float f = pow(1.0 - abs(dot(vN, vV)), 2.2);
            gl_FragColor = vec4(uColor, f * 0.32);
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat} scale={1.07}>
      <sphereGeometry args={[R, 48, 32]} />
    </mesh>
  );
}
