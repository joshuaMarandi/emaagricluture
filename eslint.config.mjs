import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // allow intentionally-unused destructured values prefixed with "_"
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }],
    },
  },
  {
    // three.js / react-three-fiber code mutates scene objects, uniforms and
    // buffers imperatively inside useFrame by design (no React state involved).
    // The React-Compiler purity/immutability rules don't model that pattern.
    files: ["components/3d/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "scripts/**", ".data/**"]),
]);

export default eslintConfig;
