import { cn } from "../../lib/utils";

const TONES = {
  brand: "bg-brand",
  positive: "bg-positive",
  caution: "bg-caution",
  negative: "bg-negative",
};

const ProgressBar = ({
  percent,
  label,
  tone = "brand",
}: {
  percent: number;
  label: string;
  tone?: keyof typeof TONES;
}) => {
  const width = Math.min(100, Math.max(0, percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      className="bg-sunk h-2 overflow-hidden rounded-full"
    >
      <div
        className={cn("h-full rounded-full", TONES[tone])}
        style={{ width: `${width}%` }}
      />
    </div>
  );
};

export default ProgressBar;
