import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { site } from "@/lib/site";
import { googleSans } from "@/lib/fonts";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { organizationJsonLd } from "@/lib/seo";
import { getDictionary } from "@/lib/i18n";
import { dirOf, intlLocale, isLocale, localePath, locales, ogLocale } from "@/lib/i18n/config";
import { getRates } from "@/lib/currency-rates";
import { getShippingSettings } from "@/lib/shipping-store";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang).meta;
  return {
    metadataBase: new URL(site.url),
    title: { default: t.title, template: `%s · ${site.name}` },
    description: t.description,
    applicationName: site.name,
    keywords: ["Tanzania agriculture", "Tanzanian export", "avocado exporter Tanzania", "cashew nuts Tanzania", "agribusiness Morogoro", "EMA Agriculture"],
    alternates: {
      canonical: localePath(lang, "/"),
      languages: Object.fromEntries([...locales.map((l) => [intlLocale[l], localePath(l, "/")]), ["x-default", "/"]]),
    },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: ogLocale[lang],
      url: localePath(lang, "/"),
      title: t.ogTitle,
      description: t.description,
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#fffcf3",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const [rates, shipping] = await Promise.all([getRates(), getShippingSettings()]);
  return (
    <html lang={intlLocale[lang]} dir={dirOf(lang)} className={googleSans.variable}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[100] rounded-full bg-forest px-5 py-3 text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {dict.common.skipToContent}
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }} />
        <I18nProvider lang={lang} dict={dict} rates={rates} shipping={shipping}>
          <SmoothScroll />
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <CartDrawer />
          <WhatsAppButton />
        </I18nProvider>
      </body>
    </html>
  );
}
