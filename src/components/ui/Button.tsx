import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

const VARIANTS = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "border border-field-line bg-panel text-ink hover:bg-sunk",
  danger: "bg-negative text-panel hover:opacity-90",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof VARIANTS };

const Button = ({
  variant = "primary",
  className,
  type = "button",
  ...rest
}: Props) => (
  <button
    type={type}
    className={cn(
      "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55",
      VARIANTS[variant],
      className,
    )}
    {...rest}
  />
);

export default Button;
