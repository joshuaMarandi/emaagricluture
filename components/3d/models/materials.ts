"use client";

import * as THREE from "three";
import { brand } from "@/lib/brand";

/** Shared PBR materials, created once and reused by every model. */
let cache: ReturnType<typeof build> | null = null;

function build() {
  const paint = (color: string, rough = 0.32) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: rough,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18,
    });
  return {
    leafPaint: paint(brand.leaf),
    leafDarkPaint: paint(brand.leafDark, 0.4),
    whitePaint: paint("#f4f4ef", 0.28),
    goldPaint: paint(brand.gold, 0.35),
    charcoal: new THREE.MeshStandardMaterial({ color: brand.charcoal, roughness: 0.55, metalness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#262626", roughness: 0.92, metalness: 0 }),
    steel: new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.28, metalness: 0.95 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: "#6d7177", roughness: 0.35, metalness: 0.9 }),
    chrome: new THREE.MeshStandardMaterial({ color: "#eef0f2", roughness: 0.08, metalness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#bcd6de",
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1,
      envMapIntensity: 1.6,
      depthWrite: false,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: "#fff7dc",
      emissive: "#fff2c4",
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    redLight: new THREE.MeshStandardMaterial({ color: "#c0392b", emissive: "#e74c3c", emissiveIntensity: 1.2 }),
    seat: new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.7 }),
    kraft: new THREE.MeshStandardMaterial({ color: "#c8a57a", roughness: 0.85 }),
    wood: new THREE.MeshStandardMaterial({ color: "#a47b4f", roughness: 0.85 }),
  };
}

export function getMaterials() {
  if (!cache) cache = build();
  return cache;
}
