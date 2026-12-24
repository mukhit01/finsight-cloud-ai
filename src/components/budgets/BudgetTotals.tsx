import { useLocale } from "../../i18n/useLocale";
import type { budgetTotals } from "../../utils/finance";

import Figure from "../ui/Figure";
import Panel from "../ui/Panel";
import ProgressBar from "../ui/ProgressBar";
import { BUDGET_STATUS } from "./status";

const BudgetTotals = ({
  totals,
  unbudgeted,
}: {
  totals: NonNullable<ReturnType<typeof budgetTotals>>;
  /** Spending this month in categories without a budget. */
  unbudgeted: number;
}) => {
  const { t, format } = useLocale();
  return (
    <Panel className="mb-4">
      <dl className="mb-4 grid gap-4 sm:grid-cols-3">
        <Figure
          label={t("budget.budgeted")}
          value={format.money(totals.limit)}
        />
        <Figure label={t("budget.spent")} value={format.money(totals.spent)} />
        <Figure
          label={totals.left < 0 ? t("budget.overBy") : t("budget.remaining")}
          value={format.money(Math.abs(totals.left))}
        />
      </dl>
      <ProgressBar
        percent={totals.percent}
        label={t("budget.totalProgress")}
        tone={BUDGET_STATUS[totals.status].bar}
      />
      <p className="text-ink-2 mt-2 text-sm">
        {t("budget.totalText", { percent: format.percent(totals.percent) })}
        {unbudgeted > 0 &&
          ` ${t("budget.unbudgeted", { amount: format.money(unbudgeted) })}`}
      </p>
    </Panel>
  );
};

export default BudgetTotals;
