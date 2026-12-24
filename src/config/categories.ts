import type { TransactionType } from "../types/finance";

/* Stored values only. Their names are in src/locales, under "labels". */

export const INCOME_CATEGORIES = [
  "salary",
  "freelance",
  "cashback",
  "refund",
  "other-income",
];

export const EXPENSE_CATEGORIES = [
  "rent",
  "food",
  "utilities",
  "transport",
  "health",
  "shopping",
  "entertainment",
  "investment",
  "transfer",
  "donation",
  "other-expense",
];

export const GOAL_CATEGORY = "Goal Contribution";
export const GOAL_PAYMENT_METHOD = "Balance";

export const PAYMENT_METHODS = ["card", "mobile", "bank", "cash"];

export const categoriesFor = (type: TransactionType): string[] => {
  if (type === "Income") return INCOME_CATEGORIES;
  if (type === "Expense") return EXPENSE_CATEGORIES;
  return [GOAL_CATEGORY];
};
