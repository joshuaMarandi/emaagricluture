"use client";

import Link from "@/components/i18n/Link";
import { useI18n } from "@/components/i18n/I18nProvider";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <section className="grid min-h-[80svh] place-items-center px-4 pt-24 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="display mt-3 text-5xl sm:text-6xl">{t.notFound.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">{t.notFound.body}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            {t.notFound.home}
          </Link>
          <Link href="/shop" className="btn btn-ghost">
            {t.notFound.shop}
          </Link>
        </div>
      </div>
    </section>
  );
}
