import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/data/demoData";
import {
  expensesByCategory,
  summarizeMonth,
  totalBalance,
} from "../../src/utils/finance";
import { currentMonth } from "../src/config";
import { buildSummary } from "../src/summary";
import { txn } from "./fixtures";

const sample = [
  txn({ id: "1", type: "Income", category: "salary", amount: 1000 }),
  txn({ id: "2", category: "food", amount: 100.1 }),
  txn({ id: "3", category: "food", amount: 200.2 }),
  txn({ id: "4", category: "rent", amount: 299.7 }),
  txn({ id: "5", type: "Goal", category: "Goal Contribution", amount: 150 }),
  txn({
    id: "6",
    type: "Income",
    category: "salary",
    amount: 800,
    date: "2026-11-30",
  }),
  txn({ id: "7", category: "rent", amount: 500, date: "2026-11-01" }),
];

describe("summary", () => {
  const summary = buildSummary(sample, "2026-12");

  it("adds up everything recorded", () => {
    expect(summary.totals).toEqual({
      income: 1800,
      expenses: 1100,
      goalSavings: 150,
      balance: 550,
      savingsRate: 38.89,
      count: 7,
    });
    expect(summary.currency).toBe("KZT");
  });

  it("summarizes the requested month", () => {
    expect(summary.monthly).toEqual({
      month: "2026-12",
      income: 1000,
      expenses: 600,
      goalSavings: 150,
      net: 400,
      remaining: 250,
      savingsRate: 40,
      count: 5,
    });
  });

  it("breaks expenses down by category, largest first", () => {
    expect(summary.expensesByCategory).toEqual([
      { category: "food", amount: 300.3, share: 50.05 },
      { category: "rent", amount: 299.7, share: 49.95 },
    ]);
  });

  it("compares with the month before", () => {
    expect(summary.comparison).toEqual({
      previousMonth: "2026-11",
      income: {
        current: 1000,
        previous: 800,
        difference: 200,
        percentChange: 25,
      },
      expenses: {
        current: 600,
        previous: 500,
        difference: 100,
        percentChange: 20,
      },
      net: {
        current: 400,
        previous: 300,
        difference: 100,
        percentChange: 33.33,
      },
    });
    expect(summary.months.map((m) => [m.month, m.net])).toEqual([
      ["2026-07", 0],
      ["2026-08", 0],
      ["2026-09", 0],
      ["2026-10", 0],
      ["2026-11", 300],
      ["2026-12", 400],
    ]);
  });

  it("crosses the new year", () => {
    const january = buildSummary(sample, "2027-01");
    expect(january.comparison.previousMonth).toBe("2026-12");
    expect(january.comparison.income.percentChange).toBe(-100);
  });

  it("has no rates without income, and never NaN", () => {
    const empty = buildSummary([], "2026-12");
    expect(empty.totals.savingsRate).toBeNull();
    expect(empty.monthly.savingsRate).toBeNull();
    expect(empty.comparison.income.percentChange).toBeNull();
    expect(empty.expensesByCategory).toEqual([]);
    expect(JSON.stringify(empty)).not.toMatch(/NaN|Infinity/);
    // A month of spending without income.
    const loss = buildSummary([txn()], "2026-12");
    expect(loss.totals).toMatchObject({ balance: -500, savingsRate: null });
  });

  it("gives the same answer for any order of records", () => {
    const tied = [
      ...sample,
      txn({ id: "8", category: "health", amount: 299.7 }),
    ];
    const expected = JSON.stringify(buildSummary(tied, "2026-12"));
    expect(JSON.stringify(buildSummary([...tied].reverse(), "2026-12"))).toBe(
      expected,
    );
    expect(JSON.stringify(buildSummary(tied, "2026-12"))).toBe(expected);
  });

  it("matches the figures the interface shows for the demo data", () => {
    const { transactions } = buildDemoData("2026-12-23");
    const result = buildSummary(transactions, "2026-12");
    const shown = summarizeMonth(transactions, "2026-12");
    expect(result.totals.balance).toBe(totalBalance(transactions));
    expect(result.monthly.income).toBe(shown.income);
    expect(result.monthly.expenses).toBe(shown.expenses);
    expect(result.monthly.savingsRate).toBeCloseTo(shown.savingsRate!, 2);
    expect(result.expensesByCategory.map((c) => c.amount)).toEqual(
      expensesByCategory(transactions, "2026-12").map((c) => c.amount),
    );
  });

  it("starts a month at midnight in Kazakhstan, not in UTC", () => {
    expect(currentMonth(new Date("2026-12-31T18:59:59Z"))).toBe("2026-12");
    expect(currentMonth(new Date("2026-12-31T19:00:00Z"))).toBe("2027-01");
  });
});
