import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "../../../src/config/categories";
import { formattersFor } from "../../../src/i18n/formatters";
import en from "../../../src/locales/en.json";
import kk from "../../../src/locales/kk.json";
import ru from "../../../src/locales/ru.json";
import type { AnalyzeRequest } from "../../../src/types/analysis";
import type { Budget, MonthKey, Transaction } from "../../../src/types/finance";
import {
  budgetProgress,
  budgetTotals,
  expensesByCategory,
  percentChange,
  type BudgetStatus,
} from "../../../src/utils/finance";
import { sumMoney } from "../../../src/utils/money";
import { CURRENCY } from "../config";
import { buildSummary } from "../summary";

/*
 * Everything the AI is told. It is built only from totals, category names and
 * limits, so titles, notes, goal names, IDs and exact dates can't get in.
 *
 * Every figure is calculated here and written the way the interface shows it,
 * so the AI has nothing to calculate and can quote amounts as they are.
 */

const LABELS: Record<AnalyzeRequest["language"], Record<string, string>> = {
  ru: ru.labels,
  kk: kk.labels,
  en: en.labels,
};

const BUDGET_STATUS: Record<BudgetStatus, string> = {
  safe: "within the limit",
  warning: "close to the limit",
  exceeded: "over the limit",
};

/** A change counts as significant from this share of the earlier amount... */
const SIGNIFICANT_PERCENT = 20;
/** ...if it is also at least this share of the month's expenses. */
const SIGNIFICANT_SHARE = 5;

interface Change {
  previousMonth: string;
  direction: "increased" | "decreased" | "unchanged";
  difference: string;
  percent: string;
}

export interface Facts {
  currency: string;
  month: string;
  /** False while the month is still running, so its totals will change. */
  monthIsComplete: boolean;
  previousMonth: string;
  previousMonthHasData: boolean;
  totals: {
    income: string;
    expenses: string;
    movedToSavingsGoals: string;
    leftOver: string;
    savingsRate: string;
  };
  incomeChange?: Change;
  expensesChange?: Change;
  /** Largest first. */
  expenseCategories: {
    category: string;
    amount: string;
    shareOfExpenses: string;
    change?: Change;
    significantChange: boolean;
  }[];
  /** Categories used last month and not this month. */
  categoriesWithoutSpendingNow: { category: string; previousMonth: string }[];
  recentMonths: {
    month: string;
    income: string;
    expenses: string;
    savingsRate: string;
  }[];
  budgets?: {
    total: { limit: string; spent: string; left: string; used: string };
    byCategory: {
      category: string;
      limit: string;
      spent: string;
      left: string;
      used: string;
      status: string;
    }[];
  };
}

export const buildFacts = (
  transactions: Transaction[],
  { month, language, budgets }: AnalyzeRequest,
  /** The month it is now, to tell whether `month` is over. */
  now: MonthKey,
): Facts => {
  const format = formattersFor(language);
  // Plain spaces and hyphens: special ones are easily garbled in a reply.
  const plain = (text: string) =>
    text.replace(/[\u00A0\u202F]/g, " ").replace("\u2212", "-");
  const money = (value: number) => plain(format.money(value));
  const percent = (value: number | null) =>
    value === null ? "not available" : plain(format.percent(value));
  /** Only known categories have a label, so no other text can pass through. */
  const label = (category: string) =>
    [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].includes(category)
      ? LABELS[language][category]
      : LABELS[language]["other-expense"];

  const { monthly, comparison, months } = buildSummary(transactions, month);
  const { previousMonth } = comparison;
  const previousMonthHasData = transactions.some((t) =>
    t.date.startsWith(previousMonth),
  );

  const change = (current: number, previous: number): Change | undefined => {
    if (!previousMonthHasData) return undefined;
    const difference = sumMoney([current, -previous]);
    const share = percentChange(current, previous);
    return {
      previousMonth: money(previous),
      direction:
        difference > 0
          ? "increased"
          : difference < 0
            ? "decreased"
            : "unchanged",
      difference: money(Math.abs(difference)),
      percent: percent(share === null ? null : Math.abs(share)),
    };
  };

  const categories = expensesByCategory(transactions, month);
  const before = new Map(
    expensesByCategory(transactions, previousMonth).map((row) => [
      row.category,
      row.amount,
    ]),
  );
  const isSignificant = (amount: number, previous: number) => {
    const difference = Math.abs(amount - previous);
    return (
      previousMonthHasData &&
      difference >= (previous * SIGNIFICANT_PERCENT) / 100 &&
      difference >= (monthly.expenses * SIGNIFICANT_SHARE) / 100
    );
  };

  const progress = budgetProgress(
    budgets.map(
      ({ category, limit }): Budget => ({
        id: category,
        category,
        limit,
        month,
        createdAt: "",
      }),
    ),
    transactions,
    month,
  );
  const totals = budgetTotals(progress);
  const usage = (row: {
    limit: number;
    spent: number;
    left: number;
    percent: number;
  }) => ({
    limit: money(row.limit),
    spent: money(row.spent),
    left: money(row.left),
    used: percent(row.percent),
  });

  return {
    currency: CURRENCY,
    month: plain(format.month(month)),
    monthIsComplete: month < now,
    previousMonth: plain(format.month(previousMonth)),
    previousMonthHasData,
    totals: {
      income: money(monthly.income),
      expenses: money(monthly.expenses),
      movedToSavingsGoals: money(monthly.goalSavings),
      leftOver: money(monthly.remaining),
      savingsRate: percent(monthly.savingsRate),
    },
    incomeChange: change(comparison.income.current, comparison.income.previous),
    expensesChange: change(
      comparison.expenses.current,
      comparison.expenses.previous,
    ),
    expenseCategories: categories.map(({ category, amount, share }) => ({
      category: label(category),
      amount: money(amount),
      shareOfExpenses: percent(share),
      change: change(amount, before.get(category) ?? 0),
      significantChange: isSignificant(amount, before.get(category) ?? 0),
    })),
    categoriesWithoutSpendingNow: [...before]
      .filter(([category]) => !categories.some((c) => c.category === category))
      .map(([category, amount]) => ({
        category: label(category),
        previousMonth: money(amount),
      })),
    recentMonths: months
      .filter((row) => row.count > 0)
      .map((row) => ({
        month: plain(format.month(row.month)),
        income: money(row.income),
        expenses: money(row.expenses),
        savingsRate: percent(row.savingsRate),
      })),
    ...(totals && {
      budgets: {
        total: usage(totals),
        byCategory: progress.map((row) => ({
          category: label(row.category),
          ...usage(row),
          status: BUDGET_STATUS[row.status],
        })),
      },
    }),
  };
};
