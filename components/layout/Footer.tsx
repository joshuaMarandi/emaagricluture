"use client";

import Link from "@/components/i18n/Link";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Mail, MapPin, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useI18n();
  const f = t.footer;
  const columns = [
    {
      title: f.company,
      links: [
        { href: "/about", label: f.aboutUs },
        { href: "/services", label: f.services },
        { href: "/community", label: f.community },
        { href: "/partners", label: f.partners },
      ],
    },
    {
      title: f.shop,
      links: [
        { href: "/shop", label: f.allProducts },
        { href: "/cart", label: f.cart },
        { href: "/orders/track", label: f.track },
        { href: "/wholesale", label: f.wholesale },
      ],
    },
    {
      title: f.connect,
      links: [
        { href: "/contact", label: f.contact },
        { href: "/partners#become-a-partner", label: f.becomePartner },
        { href: site.socials.instagram, label: "Instagram" },
        { href: site.socials.linkedin, label: "LinkedIn" },
      ],
    },
  ];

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
          <p className="mt-5 max-w-xs font-display text-xl text-white">{t.meta.tagline}.</p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
              {site.address.street}, {site.address.city}, {site.address.country}
            </li>
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
              <a dir="ltr" href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-white">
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
            © {new Date().getFullYear()} {site.legalName}. {f.rights}
          </p>
          <p>{f.strap}</p>
        </div>
      </div>
    </footer>
  );
}
