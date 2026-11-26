"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="grid min-h-[70svh] place-items-center px-4 pt-24 text-center">
      <div>
        <h1 className="display text-4xl sm:text-5xl">Something went wrong.</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">Please try again. If it keeps happening, contact us on WhatsApp and we&apos;ll help.</p>
        <button onClick={reset} className="btn btn-primary mt-8">
          Try again
        </button>
      </div>
    </section>
  );
}
