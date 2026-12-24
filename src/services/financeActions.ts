import { GOAL_CATEGORY, GOAL_PAYMENT_METHOD } from "../config/categories";
import { buildDemoData, isDemo } from "../data/demoData";
import type { Budget, Goal, MonthKey, Transaction } from "../types/finance";
import { toDateKey } from "../utils/date";
import { sumMoney } from "../utils/money";
import type { FinanceService } from "./financeService";

/* Operations that touch more than one record. */

const BATCH = 5;

/**
 * Runs a request for each item, a few at a time: one by one is slow over a
 * network, and all at once would exceed the API's limits.
 */
const forEachInBatches = async <T>(
  items: T[],
  action: (item: T) => Promise<void>,
) => {
  for (let i = 0; i < items.length; i += BATCH) {
    const results = await Promise.allSettled(
      items.slice(i, i + BATCH).map(action),
    );
    const failed = results.find((result) => result.status === "rejected");
    if (failed) throw failed.reason;
  }
};

export const contributeToGoal = async (
  service: FinanceService,
  goal: Goal,
  amount: number,
) => {
  const transaction: Transaction = {
    id: crypto.randomUUID(),
    type: "Goal",
    amount,
    category: GOAL_CATEGORY,
    title: goal.title,
    titleKey: goal.titleKey,
    note: "",
    paymentMethod: GOAL_PAYMENT_METHOD,
    date: toDateKey(new Date()),
    createdAt: new Date().toISOString(),
    goalId: goal.id,
  };
  await service.saveTransaction(transaction);
  try {
    await service.saveGoal({
      ...goal,
      savedAmount: sumMoney([goal.savedAmount, amount]),
    });
  } catch (error) {
    // Keep the two in step: undo the transaction if the goal wasn't saved.
    await service.deleteTransaction(transaction.id);
    throw error;
  }
};

/** Deletes a transaction. A goal contribution is also taken off its goal. */
export const removeTransaction = async (
  service: FinanceService,
  transaction: Transaction,
  goals: Goal[],
) => {
  await service.deleteTransaction(transaction.id);
  const goal = goals.find((g) => g.id === transaction.goalId);
  if (!goal) return;
  await service.saveGoal({
    ...goal,
    savedAmount: Math.max(0, sumMoney([goal.savedAmount, -transaction.amount])),
  });
};

/** Deletes a goal and its contributions, so the money returns to the balance. */
export const removeGoal = async (
  service: FinanceService,
  goal: Goal,
  transactions: Transaction[],
) => {
  await forEachInBatches(
    transactions.filter((t) => t.goalId === goal.id),
    (t) => service.deleteTransaction(t.id),
  );
  await service.deleteGoal(goal.id);
};

export const copyBudgets = async (
  service: FinanceService,
  budgets: Budget[],
  from: MonthKey,
  to: MonthKey,
) => {
  const taken = new Set(
    budgets.filter((b) => b.month === to).map((b) => b.category),
  );
  for (const b of budgets) {
    if (b.month !== from || taken.has(b.category)) continue;
    await service.saveBudget({
      id: crypto.randomUUID(),
      category: b.category,
      limit: b.limit,
      month: to,
      createdAt: new Date().toISOString(),
    });
  }
};

export const addDemoData = async (
  service: FinanceService,
  budgets: Budget[],
) => {
  const demo = buildDemoData(toDateKey(new Date()));
  await forEachInBatches(demo.transactions, (t) => service.saveTransaction(t));
  for (const goal of demo.goals) await service.saveGoal(goal);
  for (const b of demo.budgets) {
    // Never add a second budget for a category the person already set.
    const clash = budgets.some(
      (own) =>
        !isDemo(own) && own.month === b.month && own.category === b.category,
    );
    if (!clash) await service.saveBudget(b);
  }
};

export const dropDemoData = async (
  service: FinanceService,
  data: { transactions: Transaction[]; budgets: Budget[]; goals: Goal[] },
) => {
  const demoGoals = new Set(data.goals.filter(isDemo).map((g) => g.id));
  await forEachInBatches(
    // Contributions made to a demo goal go with it.
    data.transactions.filter(
      (t) => isDemo(t) || (t.goalId && demoGoals.has(t.goalId)),
    ),
    (t) => service.deleteTransaction(t.id),
  );
  for (const b of data.budgets.filter(isDemo)) await service.deleteBudget(b.id);
  for (const id of demoGoals) await service.deleteGoal(id);
};
