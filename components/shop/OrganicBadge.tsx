import { Leaf } from "lucide-react";

/** "Organic" chip with a leaf. Renders a <span>, so it is safe inside paragraphs. */
export function OrganicBadge({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-leaf-100 px-3 py-1 text-xs font-semibold text-leaf-700 ${className}`}>
      <Leaf className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
