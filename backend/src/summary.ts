import type { MonthKey, Transaction } from "../../src/types/finance";
import { addMonths, lastMonths } from "../../src/utils/date";
import {
  expensesByCategory,
  percentChange,
  summarizeMonth,
  totalBalance,
  type CategoryTotal,
  type MonthSummary,
} from "../../src/utils/finance";
import { sumMoney } from "../../src/utils/money";
import { CURRENCY } from "./config";

/*
 * Uses the same functions as the interface, so both always show the same
 * figures. Nothing here depends on the clock, the order of the records or AI.
 */

const MONTHS_COMPARED = 6;

export interface Comparison {
  current: number;
  previous: number;
  difference: number;
  /** Null when there is nothing above zero to compare with. */
  percentChange: number | null;
}

export interface Summary {
  month: MonthKey;
  currency: string;
  /** Everything recorded so far. */
  totals: {
    income: number;
    expenses: number;
    goalSavings: number;
    /** Income minus expenses and money moved into goals. */
    balance: number;
    /** Percentage of income not spent, or null without income. */
    savingsRate: number | null;
    count: number;
  };
  /** The requested month only. */
  monthly: MonthSummary;
  /** The requested month's expenses, largest first. */
  expensesByCategory: CategoryTotal[];
  comparison: {
    previousMonth: MonthKey;
    income: Comparison;
    expenses: Comparison;
    net: Comparison;
  };
  /** The last six months, oldest first, ending with the requested one. */
  months: MonthSummary[];
}

const round = <T extends number | null>(value: T): T =>
  (value === null ? null : Math.round(value * 100) / 100) as T;

const sumOf = (transactions: Transaction[], type: Transaction["type"]) =>
  sumMoney(transactions.filter((t) => t.type === type).map((t) => t.amount));

const compare = (current: number, previous: number): Comparison => ({
  current,
  previous,
  difference: sumMoney([current, -previous]),
  percentChange: round(percentChange(current, previous)),
});

export const buildSummary = (
  transactions: Transaction[],
  month: MonthKey,
): Summary => {
  const monthSummary = (key: MonthKey): MonthSummary => {
    const summary = summarizeMonth(transactions, key);
    return { ...summary, savingsRate: round(summary.savingsRate) };
  };
  const monthly = monthSummary(month);
  const previous = monthSummary(addMonths(month, -1));
  const income = sumOf(transactions, "Income");
  const expenses = sumOf(transactions, "Expense");

  return {
    month,
    currency: CURRENCY,
    totals: {
      income,
      expenses,
      goalSavings: sumOf(transactions, "Goal"),
      balance: totalBalance(transactions),
      savingsRate:
        income > 0
          ? round((sumMoney([income, -expenses]) / income) * 100)
          : null,
      count: transactions.length,
    },
    monthly,
    expensesByCategory: expensesByCategory(transactions, month)
      .map((row) => ({ ...row, share: round(row.share) }))
      // Equal amounts would otherwise follow the order of the records.
      .sort(
        (a, b) => b.amount - a.amount || (a.category < b.category ? -1 : 1),
      ),
    comparison: {
      previousMonth: previous.month,
      income: compare(monthly.income, previous.income),
      expenses: compare(monthly.expenses, previous.expenses),
      net: compare(monthly.net, previous.net),
    },
    months: lastMonths(month, MONTHS_COMPARED).map(monthSummary),
  };
};
