import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";
import { site } from "@/lib/site";

export const alt = `${site.name} — From the soil, with care.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social share image, generated at build time in the brand palette. */
export default async function OgImage() {
  const logo = await readFile(path.join(process.cwd(), "public/brand/logo-sm.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #fbfaf4 0%, #ebf2d3 55%, #f6e7c4 100%)",
          fontFamily: "Georgia, serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={260} height={127} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, letterSpacing: 6, color: "#5f7226", textTransform: "uppercase", fontFamily: "sans-serif" }}>
            Farming · Processing · Exporting
          </div>
          <div style={{ fontSize: 88, color: "#243812", marginTop: 16, lineHeight: 1.05 }}>From the soil, with care.</div>
          <div style={{ fontSize: 30, color: "#5e6657", marginTop: 20, fontFamily: "sans-serif" }}>Quality Tanzanian produce, delivered to the world.</div>
        </div>
        <div style={{ display: "flex", height: 14, width: "100%", borderRadius: 7, background: "linear-gradient(90deg, #9db641, #d9a33a)" }} />
      </div>
    ),
    size,
  );
}
