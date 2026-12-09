import { Fragment, type ReactNode } from "react";

/** Fills "{name}" placeholders with React nodes, e.g. a <Price/>. */
export function rich(template: string, vars: Record<string, ReactNode>): ReactNode {
  const parts = template.split(/\{(\w+)\}/g);
  return parts.map((p, i) => (i % 2 ? <Fragment key={i}>{vars[p] ?? `{${p}}`}</Fragment> : p));
}
