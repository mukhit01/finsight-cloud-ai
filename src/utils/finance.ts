import type {
  Budget,
  DateKey,
  Goal,
  MonthKey,
  Transaction,
} from "../types/finance";
import { addDays, daysInMonth, lastMonths, monthOf } from "./date";
import { sumMoney } from "./money";

/* Every figure the app shows is calculated here. Pages only display results. */

export interface MonthSummary {
  month: MonthKey;
  income: number;
  expenses: number;
  goalSavings: number;
  /** Income minus expenses, before goal contributions. */
  net: number;
  /** What is left after expenses and goal contributions. */
  remaining: number;
  /** Net as a percentage of income, or null when there is no income. */
  savingsRate: number | null;
  count: number;
}

const amountsOf = (transactions: Transaction[], type: Transaction["type"]) =>
  sumMoney(transactions.filter((t) => t.type === type).map((t) => t.amount));

export const inMonth = (transactions: Transaction[], month: MonthKey) =>
  transactions.filter((t) => monthOf(t.date) === month);

/** Newest first. Ties on the same day fall back to when they were entered. */
export const newestFirst = (transactions: Transaction[]) =>
  [...transactions].sort(
    (a, b) =>
      b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );

export type SortOrder = "newest" | "oldest" | "largest" | "smallest";

export const sortTransactions = (
  transactions: Transaction[],
  order: SortOrder,
) => {
  // Equal amounts keep the newest first.
  const items = newestFirst(transactions);
  if (order === "oldest") return items.reverse();
  if (order === "largest") return items.sort((a, b) => b.amount - a.amount);
  if (order === "smallest") return items.sort((a, b) => a.amount - b.amount);
  return items;
};

export const summarizeMonth = (
  transactions: Transaction[],
  month: MonthKey,
): MonthSummary => {
  const items = inMonth(transactions, month);
  const income = amountsOf(items, "Income");
  const expenses = amountsOf(items, "Expense");
  const goalSavings = amountsOf(items, "Goal");
  const net = sumMoney([income, -expenses]);
  return {
    month,
    income,
    expenses,
    goalSavings,
    net,
    remaining: sumMoney([net, -goalSavings]),
    savingsRate: income > 0 ? (net / income) * 100 : null,
    count: items.length,
  };
};

/** All income minus all expenses and money moved into goals. */
export const totalBalance = (transactions: Transaction[]) =>
  sumMoney(
    transactions.map((t) => (t.type === "Income" ? t.amount : -t.amount)),
  );

/** Change against an earlier value, or null when there is nothing to compare. */
export const percentChange = (
  current: number,
  previous: number,
): number | null =>
  previous > 0 ? ((current - previous) / previous) * 100 : null;

export interface CategoryTotal {
  category: string;
  amount: number;
  /** Percentage of the month's expenses. */
  share: number;
}

export const expensesByCategory = (
  transactions: Transaction[],
  month: MonthKey,
): CategoryTotal[] => {
  const groups = new Map<string, number[]>();
  for (const t of inMonth(transactions, month)) {
    if (t.type !== "Expense") continue;
    groups.set(t.category, [...(groups.get(t.category) ?? []), t.amount]);
  }
  const rows = [...groups].map(([category, amounts]) => ({
    category,
    amount: sumMoney(amounts),
  }));
  const total = sumMoney(rows.map((row) => row.amount));
  return rows
    .map((row) => ({
      ...row,
      share: total > 0 ? (row.amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
};

export type BudgetStatus = "safe" | "warning" | "exceeded";

export interface BudgetProgress extends Budget {
  spent: number;
  /** Negative when over budget. */
  left: number;
  percent: number;
  status: BudgetStatus;
}

const WARNING_AT = 80;

const progressOf = (spent: number, limit: number) => {
  const percent = limit > 0 ? (spent / limit) * 100 : spent > 0 ? 100 : 0;
  const status: BudgetStatus =
    spent > limit ? "exceeded" : percent >= WARNING_AT ? "warning" : "safe";
  return { spent, left: sumMoney([limit, -spent]), percent, status };
};

export const budgetProgress = (
  budgets: Budget[],
  transactions: Transaction[],
  month: MonthKey,
): BudgetProgress[] => {
  const spending = new Map(
    expensesByCategory(transactions, month).map((c) => [c.category, c.amount]),
  );
  return budgets
    .filter((b) => b.month === month)
    .map((b) => ({
      ...b,
      ...progressOf(spending.get(b.category) ?? 0, b.limit),
    }))
    .sort((a, b) => b.percent - a.percent);
};

/** Totals across a month's budgets, or null when none are set. */
export const budgetTotals = (rows: BudgetProgress[]) => {
  if (rows.length === 0) return null;
  const limit = sumMoney(rows.map((row) => row.limit));
  return {
    limit,
    ...progressOf(sumMoney(rows.map((row) => row.spent)), limit),
  };
};

export type GoalStatus = "not-started" | "in-progress" | "completed";

export const goalProgress = (goal: Goal) => {
  const status: GoalStatus =
    goal.savedAmount >= goal.targetAmount
      ? "completed"
      : goal.savedAmount > 0
        ? "in-progress"
        : "not-started";
  // Rounded down, so 99.6% never reads as finished.
  const percent =
    goal.targetAmount > 0
      ? Math.min(100, Math.floor((goal.savedAmount / goal.targetAmount) * 100))
      : 0;
  return {
    status,
    percent,
    left: Math.max(0, sumMoney([goal.targetAmount, -goal.savedAmount])),
  };
};

export interface FlowPoint {
  label: string;
  income: number;
  expenses: number;
}

const flow = (label: string, items: Transaction[]): FlowPoint => ({
  label,
  income: amountsOf(items, "Income"),
  expenses: amountsOf(items, "Expense"),
});

export const flowByMonth = (
  transactions: Transaction[],
  end: MonthKey,
  count: number,
  labelOf: (month: MonthKey) => string,
) =>
  lastMonths(end, count).map((month) =>
    flow(labelOf(month), inMonth(transactions, month)),
  );

/** One point per seven-day block of the month: "1–7", "8–14" and so on. */
export const flowByWeekOfMonth = (
  transactions: Transaction[],
  month: MonthKey,
) => {
  const items = inMonth(transactions, month);
  const lastDay = daysInMonth(month);
  const points: FlowPoint[] = [];
  for (let start = 1; start <= lastDay; start += 7) {
    const end = Math.min(start + 6, lastDay);
    points.push(
      flow(
        start === end ? String(start) : `${start}–${end}`,
        items.filter((t) => {
          const day = Number(t.date.slice(8));
          return day >= start && day <= end;
        }),
      ),
    );
  }
  return points;
};

export const flowByDay = (
  transactions: Transaction[],
  end: DateKey,
  count: number,
  labelOf: (day: DateKey) => string,
) =>
  Array.from({ length: count }, (_, i) => {
    const day = addDays(end, i - count + 1);
    return flow(
      labelOf(day),
      transactions.filter((t) => t.date === day),
    );
  });
