import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

const TONES = {
  neutral: "bg-sunk text-ink-2",
  brand: "bg-brand-soft text-brand",
  positive: "bg-positive-soft text-positive",
  caution: "bg-caution-soft text-caution",
  negative: "bg-negative-soft text-negative",
};

const Badge = ({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) => (
  <span
    className={cn(
      "inline-flex w-fit items-center rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap",
      TONES[tone],
    )}
  >
    {children}
  </span>
);

export default Badge;
