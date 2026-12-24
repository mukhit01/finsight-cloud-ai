import { useLocale } from "../i18n/useLocale";
import { useState } from "react";
import AIInsights from "../components/analytics/AIInsights";
import CategoryBreakdown from "../components/analytics/CategoryBreakdown";
import TrendsPanel from "../components/analytics/TrendsPanel";
import IncomeStrip from "../components/charts/IncomeStrip";
import Figure from "../components/ui/Figure";
import MonthPicker from "../components/ui/MonthPicker";
import PageHeader from "../components/ui/PageHeader";
import Panel from "../components/ui/Panel";
import { useFinance } from "../hooks/useFinance";
import { toMonthKey } from "../utils/date";
import { expensesByCategory, summarizeMonth } from "../utils/finance";

const Analytics = () => {
  const { t, format } = useLocale();
  const { transactions } = useFinance();
  const [month, setMonth] = useState(() => toMonthKey(new Date()));
  const summary = summarizeMonth(transactions, month);

  return (
    <>
      <PageHeader
        title={t("analytics.title")}
        description={t("analytics.description")}
      >
        <MonthPicker month={month} onChange={setMonth} />
      </PageHeader>

      <div className="grid gap-4">
        <Panel
          title={format.monthTitle(month)}
          description={t("common.transactionCount", { count: summary.count })}
        >
          <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Figure
              label={t("figures.income")}
              value={format.money(summary.income)}
            />
            <Figure
              label={t("figures.expenses")}
              value={format.money(summary.expenses)}
            />
            <Figure
              label={t("figures.net")}
              value={format.money(summary.net)}
            />
            <Figure
              label={t("figures.savingsRate")}
              value={format.percent(summary.savingsRate)}
            />
          </dl>
          <IncomeStrip summary={summary} />
        </Panel>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <CategoryBreakdown rows={expensesByCategory(transactions, month)} />
          <TrendsPanel transactions={transactions} month={month} />
        </div>
        {/* A new month starts afresh, without the last one's answer or error. */}
        <AIInsights key={month} month={month} />
      </div>
    </>
  );
};

export default Analytics;
