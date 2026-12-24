import { cn } from "../../lib/utils";

interface Props<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** A small set of choices where exactly one is active. */
const Segmented = <T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: Props<T>) => (
  <div
    role="group"
    aria-label={label}
    className={cn(
      "bg-sunk flex w-fit max-w-full flex-wrap gap-1 rounded-lg p-1",
      className,
    )}
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          "h-9 grow rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:-outline-offset-2",
          option.value === value
            ? "bg-panel text-ink"
            : "text-ink-2 hover:text-ink",
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default Segmented;
