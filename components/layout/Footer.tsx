"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/services", label: "Services" },
      { href: "/community", label: "Community Education" },
      { href: "/partners", label: "Partners" },
    ],
  },
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All products" },
      { href: "/cart", label: "Cart" },
      { href: "/orders/track", label: "Track an order" },
      { href: "/wholesale", label: "Wholesale & export" },
    ],
  },
  {
    title: "Connect",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/partners#become-a-partner", label: "Become a partner" },
      { href: site.socials.instagram, label: "Instagram" },
      { href: site.socials.linkedin, label: "LinkedIn" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="relative z-10 overflow-hidden bg-forest-deep text-white/80">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-leaf/20 blur-3xl"
      />
      <div className="container-ema relative grid gap-12 py-16 md:grid-cols-[1.3fr_repeat(3,1fr)] md:py-20">
        <div>
          <div className="inline-block rounded-2xl bg-white px-4 py-3">
            <Logo className="h-12 w-auto" priority={false} />
          </div>
          <p className="mt-5 max-w-xs font-display text-xl text-white">{site.tagline}.</p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
              {site.address.street}, {site.address.city}, {site.address.country}
            </li>
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-white">
                {site.phone}
              </a>
            </li>
            <li className="flex gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
              <a href={`mailto:${site.email}`} className="hover:text-white">
                {site.email}
              </a>
            </li>
          </ul>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-leaf">{col.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-ema flex flex-col gap-2 py-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalName}. All rights reserved.
          </p>
          <p>Farming · Processing · Exporting · Importing — Made in Tanzania.</p>
        </div>
      </div>
    </footer>
  );
}
