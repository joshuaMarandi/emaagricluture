/**
 * Brand palette for code that cannot read CSS variables (three.js materials,
 * OG images, emails). Keep in sync with the tokens in app/globals.css.
 */
export const brand = {
  leaf: "#9db641",
  leafLight: "#c1d676",
  leafDark: "#5f7226",
  charcoal: "#3c3c3c",
  forest: "#3e5c1e",
  forestDeep: "#243812",
  gold: "#d9a33a",
  goldSoft: "#f6e7c4",
  soil: "#7b5534",
  soilDark: "#4e3521",
  cream: "#fbfaf4",
  mist: "#f2f5ea",
  sky: "#dfeaf2",
  white: "#ffffff",
} as const;

export type BrandColor = keyof typeof brand;
