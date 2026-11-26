import Link from "next/link";

export default function NotFound() {
  return (
    <section className="grid min-h-[80svh] place-items-center px-4 pt-24 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="display mt-3 text-5xl sm:text-6xl">This field is still fallow.</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Back home
          </Link>
          <Link href="/shop" className="btn btn-ghost">
            Visit the shop
          </Link>
        </div>
      </div>
    </section>
  );
}
