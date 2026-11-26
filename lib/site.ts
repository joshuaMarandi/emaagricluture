/**
 * Company facts used across the site, SEO and structured data.
 * Contact details below come from the company profile in public/brand —
 * please confirm they are the real, current values before launch.
 */
export const site = {
  name: "EMA Agriculture",
  legalName: "EMA Agriculture Ltd",
  tagline: "Nurturing Nature, Delivering Value",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "EMA Agriculture is a Tanzanian agribusiness that farms, processes, exports and imports quality African produce — avocados, cashew nuts, coffee, spices, tea, vanilla and more.",
  email: "info@emaagriculture.co.tz",
  phone: "+255 754 123 456",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "255754123456",
  address: {
    street: "P.O. Box 123",
    city: "Morogoro",
    country: "Tanzania",
    countryCode: "TZ",
  },
  geo: { lat: -6.8211, lng: 37.6608 },
  socials: {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    linkedin: "https://linkedin.com/",
    x: "https://x.com/",
  },
  currency: "TZS",
  locale: "en",
} as const;

export const nav = [
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/community", label: "Community" },
  { href: "/partners", label: "Partners" },
  { href: "/shop", label: "Shop" },
  { href: "/contact", label: "Contact" },
] as const;
