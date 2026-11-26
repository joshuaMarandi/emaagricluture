import Image from "next/image";

/** Official EMA logo (transparent PNG extracted from public/brand/logo.pdf). */
export function Logo({ className, priority = true }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo-sm.png"
      alt="EMA Agriculture"
      width={420}
      height={205}
      priority={priority}
      className={className}
    />
  );
}
