import { cn } from "@/lib/format";
import { Reveal } from "./Reveal";

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "center",
  className,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <Reveal className={cn(align === "center" && "mx-auto text-center", "max-w-3xl", className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Tag className="display mt-3 text-4xl sm:text-5xl lg:text-[3.6rem]">{title}</Tag>
      {intro && <p className={cn("mt-5 text-lg leading-relaxed text-muted", align === "center" && "mx-auto max-w-2xl")}>{intro}</p>}
    </Reveal>
  );
}
