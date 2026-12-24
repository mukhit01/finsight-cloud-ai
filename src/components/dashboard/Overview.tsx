import { useLocale } from "../../i18n/useLocale";
import type { MonthKey, Transaction } from "../../types/finance";
import { addMonths } from "../../utils/date";
import {
  percentChange,
  summarizeMonth,
  totalBalance,
} from "../../utils/finance";

import IncomeStrip from "../charts/IncomeStrip";
import Change from "../ui/Change";
import Figure from "../ui/Figure";
import Panel from "../ui/Panel";

const Overview = ({
  transactions,
  month,
}: {
  transactions: Transaction[];
  month: MonthKey;
}) => {
  const { t, format } = useLocale();
  const current = summarizeMonth(transactions, month);
  const previous = summarizeMonth(transactions, addMonths(month, -1));
  const since = previous.month;
  const balance = totalBalance(transactions);

  return (
    <Panel className="p-0 sm:p-0">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="col-span-full lg:col-span-1">
          <dt className="text-ink-2">{t("figures.totalBalance")}</dt>
          <dd>
            <span className="money block text-[2rem] leading-tight font-semibold tracking-tight sm:text-4xl">
              {format.money(balance)}
            </span>
            <span className="text-ink-2 text-sm">
              {t("figures.totalBalanceNote")}
            </span>
          </dd>
        </div>
        <Figure
          label={t("figures.monthlyIncome")}
          value={format.money(current.income)}
          note={
            <Change
              value={percentChange(current.income, previous.income)}
              since={since}
              goodWhen="up"
            />
          }
        />
        <Figure
          label={t("figures.monthlyExpenses")}
          value={format.money(current.expenses)}
          note={
            <Change
              value={percentChange(current.expenses, previous.expenses)}
              since={since}
              goodWhen="down"
            />
          }
        />
        <Figure
          label={t("figures.savingsRate")}
          value={format.percent(current.savingsRate)}
          note={
            <span className="text-ink-2 text-sm">
              {current.savingsRate === null
                ? t("figures.savingsRateMissing")
                : t("figures.savingsRateNote")}
            </span>
          }
        />
      </dl>
      <div className="border-t p-4 sm:p-6">
        <h2 className="mb-3 font-semibold">
          {t("strip.title", {
            month: format.monthName(month),
            monthTitle: format.monthNameTitle(month),
          })}
        </h2>
        <IncomeStrip summary={current} />
      </div>
    </Panel>
  );
};

export default Overview;
