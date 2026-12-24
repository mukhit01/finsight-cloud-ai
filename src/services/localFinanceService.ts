import { withTitleKey } from "../data/demoData";
import type { Budget, Goal, MonthKey, Transaction } from "../types/finance";
import { monthOf, toDateKey } from "../utils/date";
import { ServiceError, type FinanceService } from "./financeService";

/*
 * Keeps data in this browser, using the same keys and shapes as earlier
 * versions of the app so existing records keep working.
 */
const TRANSACTIONS_PREFIX = "Transactions_";
const BUDGETS_KEY = "budgets";
const GOALS_KEY = "goals";

const read = <T>(key: string, fallback: T): T => {
  const text = localStorage.getItem(key);
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    // Stop here: carrying on would overwrite the damaged record.
    throw new ServiceError("damaged", key);
  }
};

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new ServiceError("storage");
  }
};

const transactionKeys = () =>
  Object.keys(localStorage).filter((key) =>
    key.startsWith(TRANSACTIONS_PREFIX),
  );

/** Earlier versions stored the payment method "upi". */
const upgradeTransaction = (t: Transaction): Transaction =>
  withTitleKey(
    t.paymentMethod === "upi" ? { ...t, paymentMethod: "mobile" } : t,
  );

/** Earlier versions stored deadlines as full timestamps. */
const upgradeGoal = (goal: Goal): Goal =>
  withTitleKey({
    id: goal.id,
    title: goal.title,
    titleKey: goal.titleKey,
    targetAmount: goal.targetAmount,
    savedAmount: goal.savedAmount,
    createdAt: goal.createdAt,
    deadline: goal.deadline?.includes("T")
      ? toDateKey(new Date(goal.deadline))
      : goal.deadline,
  });

type StoredBudgets = Record<MonthKey, Budget[]>;

const removeTransaction = (id: string, exceptKey?: string) => {
  for (const key of transactionKeys()) {
    if (key === exceptKey) continue;
    const items = read<Transaction[]>(key, []);
    const kept = items.filter((t) => t.id !== id);
    if (kept.length !== items.length) write(key, kept);
  }
};

const withItem = <T extends { id: string }>(items: T[], item: T): T[] =>
  items.some((other) => other.id === item.id)
    ? items.map((other) => (other.id === item.id ? item : other))
    : [...items, item];

export const localFinanceService: FinanceService = {
  async listTransactions() {
    return transactionKeys()
      .flatMap((key) => read<Transaction[]>(key, []))
      .map(upgradeTransaction);
  },

  async saveTransaction(transaction) {
    const key = TRANSACTIONS_PREFIX + monthOf(transaction.date);
    // Write the new copy first, so a failed save can't lose the record.
    write(key, withItem(read<Transaction[]>(key, []), transaction));
    removeTransaction(transaction.id, key);
  },

  async deleteTransaction(id) {
    removeTransaction(id);
  },

  async listBudgets() {
    const stored = read<StoredBudgets>(BUDGETS_KEY, {});
    return Object.entries(stored).flatMap(([month, budgets]) =>
      budgets.map(({ id, category, limit, createdAt }) => ({
        id,
        category,
        limit,
        month,
        createdAt,
      })),
    );
  },

  async saveBudget(budget) {
    const stored = read<StoredBudgets>(BUDGETS_KEY, {});
    stored[budget.month] = withItem(stored[budget.month] ?? [], budget);
    write(BUDGETS_KEY, stored);
  },

  async deleteBudget(id) {
    const stored = read<StoredBudgets>(BUDGETS_KEY, {});
    for (const month of Object.keys(stored)) {
      stored[month] = stored[month].filter((b) => b.id !== id);
    }
    write(BUDGETS_KEY, stored);
  },

  async listGoals() {
    return read<Goal[]>(GOALS_KEY, []).map(upgradeGoal);
  },

  async saveGoal(goal) {
    write(GOALS_KEY, withItem(read<Goal[]>(GOALS_KEY, []), goal));
  },

  async deleteGoal(id) {
    write(
      GOALS_KEY,
      read<Goal[]>(GOALS_KEY, []).filter((goal) => goal.id !== id),
    );
  },
};
