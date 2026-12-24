import { useLocale } from "../../i18n/useLocale";

import type { CategoryTotal } from "../../utils/finance";

import { SERIES } from "../charts/series";
import EmptyState from "../ui/EmptyState";
import Panel from "../ui/Panel";

/** Ranked bars, each labelled directly so no color key is needed. */
const CategoryBreakdown = ({ rows }: { rows: CategoryTotal[] }) => {
  const { t, format, label } = useLocale();
  return (
    <Panel
      title={t("analytics.byCategory")}
      description={t("analytics.largestFirst")}
    >
      {rows.length === 0 ? (
        <EmptyState title={t("analytics.noExpenses")}>
          {t("analytics.noExpensesText")}
        </EmptyState>
      ) : (
        <ul className="grid gap-4">
          {rows.map((row) => (
            <li key={row.category}>
              <div className="mb-1 flex justify-between gap-4">
                <span>{label(row.category)}</span>
                <span className="money font-medium">
                  {format.money(row.amount)}
                  <span className="text-ink-2 inline-block w-16 text-right font-normal">
                    {format.percent(row.share)}
                  </span>
                </span>
              </div>
              <div
                className="h-2.5 rounded-r-sm"
                style={{
                  width: `${(row.amount / rows[0].amount) * 100}%`,
                  minWidth: 2,
                  background: SERIES.expenses.color,
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

export default CategoryBreakdown;
