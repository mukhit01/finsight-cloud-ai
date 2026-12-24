import { useLocale } from "../../i18n/useLocale";
import type { TooltipContentProps } from "recharts";

const ChartTooltip = ({
  active,
  payload,
  label,
}: Partial<TooltipContentProps>) => {
  const { format } = useLocale();
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-panel rounded-lg border px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-semibold">{label}</p>
      {payload.map((item) => (
        <p key={String(item.dataKey)} className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-xs"
            style={{ background: item.color }}
          />
          <span className="text-ink-2">{item.name}</span>
          <span className="money ml-auto pl-4 font-medium">
            {format.money(Number(item.value))}
          </span>
        </p>
      ))}
    </div>
  );
};

export default ChartTooltip;
