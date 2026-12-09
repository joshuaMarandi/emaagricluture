import type { Metadata } from "next";
import "./globals.css";
import { googleSans } from "@/lib/fonts";

export const metadata: Metadata = { title: "404 — Page not found", robots: { index: false } };

/** Fallback 404 for URLs outside every layout (e.g. unknown /admin paths). */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={googleSans.variable}>
      <body className="grid min-h-dvh place-items-center px-4 text-center">
        <div>
          <p className="eyebrow">404</p>
          <h1 className="display mt-3 text-5xl">This field is still fallow.</h1>
          <p className="mx-auto mt-4 max-w-md text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="btn btn-primary mt-8">
            Back home
          </a>
        </div>
      </body>
    </html>
  );
}
