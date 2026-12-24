import { useLocale } from "../../i18n/useLocale";
import { useState } from "react";
import type { DateKey, Transaction } from "../../types/finance";
import { monthOf } from "../../utils/date";
import { flowByDay, flowByMonth, flowByWeekOfMonth } from "../../utils/finance";
import FlowBarChart from "../charts/FlowBarChart";
import Panel from "../ui/Panel";
import Segmented from "../ui/Segmented";

type Period = "week" | "month" | "half-year";

const FlowPanel = ({
  transactions,
  today,
  className,
}: {
  transactions: Transaction[];
  today: DateKey;
  className?: string;
}) => {
  const { t, format } = useLocale();
  const [period, setPeriod] = useState<Period>("half-year");
  const month = monthOf(today);
  const data = {
    week: () => flowByDay(transactions, today, 7, format.weekday),
    month: () => flowByWeekOfMonth(transactions, month),
    "half-year": () => flowByMonth(transactions, month, 6, format.monthShort),
  }[period]();

  return (
    <Panel
      title={t("dashboard.flowTitle")}
      className={className}
      action={
        <Segmented
          label={t("dashboard.period")}
          options={[
            { value: "week", label: t("dashboard.week") },
            { value: "month", label: t("dashboard.month") },
            { value: "half-year", label: t("dashboard.halfYear") },
          ]}
          value={period}
          onChange={setPeriod}
        />
      }
    >
      <FlowBarChart data={data} />
    </Panel>
  );
};

export default FlowPanel;
