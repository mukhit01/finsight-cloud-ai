import { describe, expect, it } from "vitest";
import type { Budget, Transaction } from "../src/types/finance";
import {
  filterTransactions,
  NO_FILTERS,
} from "../src/utils/filterTransactions";
import {
  budgetProgress,
  budgetTotals,
  expensesByCategory,
  flowByDay,
  flowByMonth,
  flowByWeekOfMonth,
  goalProgress,
  percentChange,
  sortTransactions,
  summarizeMonth,
  totalBalance,
} from "../src/utils/finance";

let next = 0;
const txn = (values: Partial<Transaction>): Transaction => ({
  id: String(next++),
  type: "Expense",
  amount: 100,
  category: "food",
  title: "Lunch",
  note: "",
  paymentMethod: "card",
  date: "2026-12-10",
  createdAt: "2026-12-10T10:00:00.000Z",
  ...values,
});

const budget = (values: Partial<Budget>): Budget => ({
  id: "b",
  category: "food",
  limit: 1000,
  month: "2026-12",
  createdAt: "",
  ...values,
});

const sample = [
  txn({ type: "Income", category: "salary", amount: 1000, date: "2026-12-01" }),
  txn({ amount: 300, date: "2026-12-31" }),
  txn({ amount: 100, category: "transport" }),
  txn({ type: "Goal", category: "Goal Contribution", amount: 200 }),
  txn({ amount: 50, date: "2026-11-30" }),
];

describe("summaries", () => {
  it("adds up a month, including its first and last day", () => {
    expect(summarizeMonth(sample, "2026-12")).toEqual({
      month: "2026-12",
      income: 1000,
      expenses: 400,
      goalSavings: 200,
      net: 600,
      remaining: 400,
      savingsRate: 60,
      count: 4,
    });
  });

  it("has no savings rate without income", () => {
    expect(summarizeMonth(sample, "2026-11").savingsRate).toBeNull();
    expect(summarizeMonth([], "2026-11").savingsRate).toBeNull();
  });

  it("calculates the all-time balance", () => {
    expect(totalBalance(sample)).toBe(350);
  });

  it("has no change when there is nothing to compare with", () => {
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(150, 100)).toBe(50);
  });

  it("ranks expense categories", () => {
    expect(expensesByCategory(sample, "2026-12")).toEqual([
      { category: "food", amount: 300, share: 75 },
      { category: "transport", amount: 100, share: 25 },
    ]);
  });
});

describe("sorting", () => {
  it("orders by date or amount", () => {
    const amounts = (order: Parameters<typeof sortTransactions>[1]) =>
      sortTransactions(sample, order).map((t) => t.amount);
    expect(amounts("newest")).toEqual([300, 100, 200, 1000, 50]);
    expect(amounts("oldest")).toEqual([50, 1000, 200, 100, 300]);
    expect(amounts("largest")).toEqual([1000, 300, 200, 100, 50]);
    expect(amounts("smallest")).toEqual([50, 100, 200, 300, 1000]);
  });
});

describe("budgets", () => {
  it("reports no totals when there are no budgets", () => {
    expect(budgetTotals(budgetProgress([], sample, "2026-12"))).toBeNull();
  });

  it("never gives NaN for a zero limit", () => {
    const [row] = budgetProgress([budget({ limit: 0 })], [], "2026-12");
    expect(row.percent).toBe(0);
    expect(row.status).toBe("safe");
  });

  it("sets the status from what was spent", () => {
    const statusAt = (limit: number) =>
      budgetProgress([budget({ limit })], sample, "2026-12")[0].status;
    expect(statusAt(1000)).toBe("safe");
    expect(statusAt(375)).toBe("warning");
    expect(statusAt(300)).toBe("warning");
    expect(statusAt(299)).toBe("exceeded");
  });

  it("only uses budgets and spending from the chosen month", () => {
    const rows = budgetProgress(
      [budget({}), budget({ id: "old", month: "2026-11" })],
      sample,
      "2026-11",
    );
    expect(rows.map((r) => [r.id, r.spent])).toEqual([["old", 50]]);
  });
});

describe("goals", () => {
  const goal = (savedAmount: number, targetAmount = 1000) =>
    goalProgress({
      id: "g",
      title: "",
      targetAmount,
      savedAmount,
      createdAt: "",
    });

  it("tracks status and progress", () => {
    expect(goal(0)).toEqual({ status: "not-started", percent: 0, left: 1000 });
    expect(goal(999)).toEqual({ status: "in-progress", percent: 99, left: 1 });
    expect(goal(1000)).toEqual({ status: "completed", percent: 100, left: 0 });
  });
});

describe("chart data", () => {
  const total = (points: { expenses: number }[]) =>
    points.reduce((sum, p) => sum + p.expenses, 0);

  it("places every transaction of the month in one block", () => {
    const points = flowByWeekOfMonth(sample, "2026-12");
    expect(points.map((p) => p.label)).toEqual([
      "1–7",
      "8–14",
      "15–21",
      "22–28",
      "29–31",
    ]);
    expect(total(points)).toBe(400);
    expect(points[4].expenses).toBe(300);
  });

  it("spans a month boundary in the seven-day view", () => {
    const points = flowByDay(sample, "2026-12-01", 7, (day) => day);
    expect(points).toHaveLength(7);
    expect(points[5].expenses).toBe(50);
    expect(points[6].income).toBe(1000);
  });

  it("orders months oldest first", () => {
    const points = flowByMonth(sample, "2026-12", 6, (month) => month);
    expect(points.map((p) => p.label)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(points[4].expenses).toBe(50);
  });
});

describe("search and filters", () => {
  const items = [
    txn({ title: "Weekly groceries", note: "Magnum" }),
    txn({ title: "Taxi", category: "transport", paymentMethod: "mobile" }),
  ];
  const textOf = (t: Transaction) =>
    [
      t.title,
      t.note,
      t.paymentMethod === "mobile" ? "Мобильный платёж" : "Карта",
    ].join(" ");
  const find = (values: object) =>
    filterTransactions(items, { ...NO_FILTERS, ...values }, textOf).map(
      (t) => t.title,
    );

  it("searches the text shown on screen", () => {
    expect(find({ search: "GROC" })).toEqual(["Weekly groceries"]);
    expect(find({ search: "magnum weekly" })).toEqual(["Weekly groceries"]);
    expect(find({ search: "мобильный ПЛАТЁЖ" })).toEqual(["Taxi"]);
    expect(find({ search: "rent" })).toEqual([]);
  });

  it("combines filters", () => {
    expect(find({})).toHaveLength(2);
    expect(find({ category: "transport", method: "mobile" })).toEqual(["Taxi"]);
    expect(find({ type: "Income" })).toEqual([]);
  });
});
