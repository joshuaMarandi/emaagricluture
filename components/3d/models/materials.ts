"use client";

import * as THREE from "three";
import { brand } from "@/lib/brand";
import { addGrime } from "../assets";

/** Shared PBR materials, created once and reused by every model. */
let cache: ReturnType<typeof build> | null = null;

function build() {
  // Working-machine paint: satin, not candy gloss. A thin, broken clearcoat plus a
  // dusting of soil all over (heavier low down) is what stops it reading as plastic.
  const paint = (color: string, rough = 0.42, grime = 0, dust = 0.5) => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.38,
    });
    if (grime > 0) addGrime(m, { height: grime, amount: 0.85, dust });
    return m;
  };
  const metal = (color: string, rough: number, metalness = 0.9, grime = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness });
    if (grime > 0) addGrime(m, { height: grime, amount: 0.9 });
    return m;
  };
  const rubber = new THREE.MeshStandardMaterial({ color: "#272523", roughness: 0.95, metalness: 0 });
  addGrime(rubber, { height: 0.45, color: "#4f3a28", amount: 0.4, dust: 0.25 });

  return {
    // vehicles (grimed on the lower ~0.9 m like working machines)
    bodyPaint: paint("#3a9123", 0.4, 0.85, 0.55), // EMA tractor green (bold, but real paint)
    bodyPaintClean: paint("#3a9123", 0.36),
    leafPaint: paint(brand.leaf, 0.4),
    leafDarkPaint: paint(brand.leafDark, 0.45),
    whitePaint: paint("#efeee8", 0.34),
    whiteTruckPaint: paint("#f2f1ec", 0.3, 0.6, 0.35),
    goldPaint: paint("#eda81c", 0.4, 0.9, 0.6),
    goldPaintClean: paint(brand.gold, 0.36),
    orangePaint: paint(brand.orange, 0.4),
    charcoal: metal("#262626", 0.55, 0.35, 0.8),
    chassis: metal("#1c1c1c", 0.6, 0.4, 1.1),
    rubber,
    steel: metal("#c9ccd0", 0.28, 0.95),
    darkSteel: metal("#5f646a", 0.35, 0.9),
    chrome: metal("#f1f3f5", 0.06, 1),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#9fb9c4",
      roughness: 0.03,
      metalness: 0.1,
      transparent: true,
      opacity: 0.38,
      clearcoat: 1,
      envMapIntensity: 2,
      depthWrite: false,
    }),
    tintedGlass: new THREE.MeshPhysicalMaterial({ color: "#1e2a30", roughness: 0.05, metalness: 0.3, clearcoat: 1, envMapIntensity: 1.8 }),
    headlight: new THREE.MeshStandardMaterial({ color: "#fffbe8", emissive: "#fff4cf", emissiveIntensity: 2.4, roughness: 0.1 }),
    amber: new THREE.MeshStandardMaterial({ color: "#ff9a1a", emissive: "#ff8a00", emissiveIntensity: 1.6, roughness: 0.2 }),
    redLight: new THREE.MeshStandardMaterial({ color: "#b3261e", emissive: "#e53935", emissiveIntensity: 1.2 }),
    seat: new THREE.MeshStandardMaterial({ color: "#232323", roughness: 0.75 }),
    kraft: new THREE.MeshStandardMaterial({ color: "#c9a274", roughness: 0.85 }),
    wood: new THREE.MeshStandardMaterial({ color: "#9c7148", roughness: 0.85 }),
    crate: new THREE.MeshStandardMaterial({ color: "#2f8f2a", roughness: 0.55, metalness: 0 }),
    avocado: new THREE.MeshPhysicalMaterial({ color: "#2c4a19", roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5 }),
  };
}

export function getMaterials() {
  if (!cache) cache = build();
  return cache;
}
