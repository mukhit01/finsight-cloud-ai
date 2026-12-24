import type en from "../locales/en.json";
import type { Budget, Goal, Transaction } from "../types/finance";

/**
 * Everything the app needs from storage. The UI depends only on this, so
 * moving from the browser to AWS means swapping the implementation.
 */
export interface FinanceService {
  listTransactions(): Promise<Transaction[]>;
  /** Creates the transaction, or replaces the one with the same ID. */
  saveTransaction(transaction: Transaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;

  listBudgets(): Promise<Budget[]>;
  saveBudget(budget: Budget): Promise<void>;
  deleteBudget(id: string): Promise<void>;

  listGoals(): Promise<Goal[]>;
  saveGoal(goal: Goal): Promise<void>;
  deleteGoal(id: string): Promise<void>;
}

export type ErrorKey = keyof (typeof en)["errors"];

/** A failure the interface can explain in the person's own language. */
export class ServiceError extends Error {
  readonly key: ErrorKey;
  /** Names the damaged record, for the "damaged" error. */
  readonly detail?: string;

  constructor(key: ErrorKey, detail?: string) {
    super(detail ? `${key}: ${detail}` : key);
    this.name = "ServiceError";
    this.key = key;
    this.detail = detail;
  }
}
