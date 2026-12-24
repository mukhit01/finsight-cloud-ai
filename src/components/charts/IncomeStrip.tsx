import { useLocale } from "../../i18n/useLocale";
import type { MonthSummary } from "../../utils/finance";

import { SERIES } from "./series";

/** One bar showing where the month's income went. */
const IncomeStrip = ({ summary }: { summary: MonthSummary }) => {
  const { t, format } = useLocale();
  const { income, expenses, goalSavings, remaining } = summary;
  const used = expenses + goalSavings;
  // When more went out than came in, the bar shows what went out.
  const total = Math.max(income, used);
  if (total === 0) {
    return <p className="text-ink-2">{t("strip.empty")}</p>;
  }

  const parts = [
    { ...SERIES.expenses, label: t("series.expenses"), amount: expenses },
    { ...SERIES.goals, label: t("series.goals"), amount: goalSavings },
    { ...SERIES.left, label: t("series.left"), amount: Math.max(0, remaining) },
  ];

  return (
    <div>
      <div aria-hidden className="flex h-7 gap-0.5 overflow-hidden rounded-md">
        {parts
          .filter((part) => part.amount > 0)
          .map((part) => (
            <div
              key={part.label}
              style={{ flex: `${part.amount} 0 0px`, background: part.color }}
            />
          ))}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 max-sm:flex-col">
        {parts.map((part) => (
          <div
            key={part.label}
            className="flex items-baseline gap-2 max-sm:justify-between"
          >
            <dt className="text-ink-2 flex items-center gap-2 text-sm whitespace-nowrap">
              <span
                className="size-2.5 shrink-0 rounded-xs"
                style={{ background: part.color }}
              />
              {part.label}
            </dt>
            <dd className="money font-medium">
              {format.money(part.amount)}
              {income > 0 && (
                <span className="text-ink-2 ml-2 text-sm font-normal">
                  {format.percent((part.amount / income) * 100)}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {remaining < 0 && (
        <p className="text-negative mt-3 text-sm">
          {t("strip.overspent", { amount: format.money(-remaining) })}
        </p>
      )}
    </div>
  );
};

export default IncomeStrip;
