import { useLocale } from "../../i18n/useLocale";
import { useState } from "react";
import type { MonthKey, Transaction } from "../../types/finance";
import { lastMonths } from "../../utils/date";
import { flowByMonth, summarizeMonth } from "../../utils/finance";
import TrendLineChart from "../charts/TrendLineChart";
import Panel from "../ui/Panel";
import Segmented from "../ui/Segmented";

type Range = "6" | "12";

const TrendsPanel = ({
  transactions,
  month,
}: {
  transactions: Transaction[];
  month: MonthKey;
}) => {
  const { t, format } = useLocale();
  const [range, setRange] = useState<Range>("6");
  const count = Number(range);
  const rows = lastMonths(month, count)
    .map((m) => summarizeMonth(transactions, m))
    .reverse();

  return (
    <Panel
      title={t("analytics.trends")}
      description={t("analytics.upTo", { month: format.month(month) })}
      action={
        <Segmented
          label={t("analytics.range")}
          options={[
            { value: "6", label: t("analytics.sixMonths") },
            { value: "12", label: t("analytics.twelveMonths") },
          ]}
          value={range}
          onChange={setRange}
        />
      }
    >
      <TrendLineChart
        data={flowByMonth(transactions, month, count, format.monthShort)}
      />
      <details className="mt-4 border-t pt-4">
        <summary className="text-brand w-fit cursor-pointer font-medium">
          {t("analytics.showFigures")}
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="text-ink-2">
              <tr className="*:pb-2 *:pl-4 *:font-medium">
                <th className="pl-0! text-left">{t("analytics.month")}</th>
                <th>{t("figures.income")}</th>
                <th>{t("figures.expenses")}</th>
                <th>{t("figures.net")}</th>
                <th>{t("figures.savingsRate")}</th>
              </tr>
            </thead>
            <tbody className="money divide-y">
              {rows.map((row) => (
                <tr key={row.month} className="*:py-2 *:pl-4">
                  <th className="pl-0! text-left font-normal">
                    {format.monthTitle(row.month)}
                  </th>
                  <td>{format.money(row.income)}</td>
                  <td>{format.money(row.expenses)}</td>
                  <td>{format.money(row.net)}</td>
                  <td>{format.percent(row.savingsRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Panel>
  );
};

export default TrendsPanel;
