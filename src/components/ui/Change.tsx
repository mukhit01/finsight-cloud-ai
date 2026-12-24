import { useLocale } from "../../i18n/useLocale";
import { cn } from "../../lib/utils";
import type { MonthKey } from "../../types/finance";

/** Says in words how a figure moved, colored by whether that is good. */
const Change = ({
  value,
  since,
  goodWhen,
}: {
  value: number | null;
  since: MonthKey;
  goodWhen: "up" | "down";
}) => {
  const { t, format } = useLocale();
  const month = {
    month: format.monthName(since),
    monthTitle: format.monthNameTitle(since),
  };
  const rounded = value === null ? 0 : Math.round(value * 10) / 10;
  if (value === null || rounded === 0) {
    return (
      <span className="text-ink-2 text-sm">
        {t(value === null ? "change.none" : "change.same", month)}
      </span>
    );
  }
  const good = rounded > 0 === (goodWhen === "up");
  return (
    <span className={cn("text-sm", good ? "text-positive" : "text-negative")}>
      {t(rounded > 0 ? "change.more" : "change.less", {
        ...month,
        percent: format.percent(Math.abs(rounded)),
      })}
    </span>
  );
};

export default Change;
