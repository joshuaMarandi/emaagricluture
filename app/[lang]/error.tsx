"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="grid min-h-[70svh] place-items-center px-4 pt-24 text-center">
      <div>
        <h1 className="display text-4xl sm:text-5xl">{t.error.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">{t.error.body}</p>
        <button onClick={reset} className="btn btn-primary mt-8">
          {t.common.tryAgain}
        </button>
      </div>
    </section>
  );
}
