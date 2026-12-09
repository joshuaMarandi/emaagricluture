import type { Metadata, Viewport } from "next";
import "../globals.css";
import { googleSans } from "@/lib/fonts";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Admin", template: "%s · EMA Admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#fffcf3", width: "device-width", initialScale: 1 };

/** Root layout for the back office (English only, no public chrome). */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={googleSans.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
