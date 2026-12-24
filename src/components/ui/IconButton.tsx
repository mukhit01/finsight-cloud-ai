import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

/** An icon-only button. `label` is what screen readers announce. */
const IconButton = ({
  label,
  className,
  ...rest
}: ComponentProps<"button"> & { label: string }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={cn(
      "text-ink-2 hover:bg-sunk hover:text-ink inline-flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-40",
      className,
    )}
    {...rest}
  />
);

export default IconButton;
