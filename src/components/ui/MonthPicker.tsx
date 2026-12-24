import { useLocale } from "../../i18n/useLocale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MonthKey } from "../../types/finance";
import { addMonths } from "../../utils/date";
import IconButton from "./IconButton";

const MonthPicker = ({
  month,
  onChange,
}: {
  month: MonthKey;
  onChange: (month: MonthKey) => void;
}) => {
  const { t, format } = useLocale();
  return (
    <div className="bg-panel flex h-11 items-center rounded-lg border">
      <IconButton
        label={t("common.previousMonth")}
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft size={18} />
      </IconButton>
      <span
        aria-live="polite"
        className="min-w-40 px-1 text-center font-medium"
      >
        {format.monthTitle(month)}
      </span>
      <IconButton
        label={t("common.nextMonth")}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight size={18} />
      </IconButton>
    </div>
  );
};

export default MonthPicker;
