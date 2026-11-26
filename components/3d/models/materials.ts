"use client";

import * as THREE from "three";
import { brand } from "@/lib/brand";
import { addGrime } from "../assets";

/** Shared PBR materials, created once and reused by every model. */
let cache: ReturnType<typeof build> | null = null;

function build() {
  const paint = (color: string, rough = 0.32, grime = 0) => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    });
    if (grime > 0) addGrime(m, { height: grime, amount: 0.85 });
    return m;
  };
  const metal = (color: string, rough: number, metalness = 0.9, grime = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness });
    if (grime > 0) addGrime(m, { height: grime, amount: 0.9 });
    return m;
  };
  const rubber = new THREE.MeshStandardMaterial({ color: "#1d1d1d", roughness: 0.88, metalness: 0 });
  addGrime(rubber, { height: 0.9, color: "#5e3f26", amount: 0.7 });

  return {
    // vehicles (grimed on the lower ~0.9 m like working machines)
    bodyPaint: paint("#3f9c22", 0.28, 0.85), // EMA tractor green (bold)
    bodyPaintClean: paint("#3f9c22", 0.26),
    leafPaint: paint(brand.leaf, 0.3),
    leafDarkPaint: paint(brand.leafDark, 0.38),
    whitePaint: paint("#f5f5f0", 0.26),
    whiteTruckPaint: paint("#f7f7f4", 0.22, 0.6),
    goldPaint: paint(brand.gold, 0.3, 0.9),
    goldPaintClean: paint(brand.gold, 0.3),
    orangePaint: paint(brand.orange, 0.32),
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
