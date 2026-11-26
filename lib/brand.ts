/**
 * Brand palette for code that cannot read CSS variables (three.js materials,
 * OG images, emails). Keep in sync with the tokens in app/globals.css.
 */
export const brand = {
  leaf: "#5db52a",
  leafLight: "#a3da66",
  leafDark: "#367a18",
  logoLeaf: "#9db641",
  charcoal: "#2f2f2f",
  forest: "#2e8b24",
  forestDeep: "#173f0d",
  gold: "#ffb81c",
  goldSoft: "#fff0c2",
  orange: "#ff7a1a",
  soil: "#8a4b24",
  soilDark: "#5a2f17",
  cream: "#fffcf3",
  mist: "#f3f9e8",
  sky: "#dfeaf2",
  white: "#ffffff",
} as const;

export type BrandColor = keyof typeof brand;
