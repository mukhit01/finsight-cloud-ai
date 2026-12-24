import { createContext } from "react";
import type { Budget, Goal, MonthKey, Transaction } from "../types/finance";

export interface FinanceStore {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  hasDemoData: boolean;

  /* Each action saves first, then updates the screen. It throws on failure. */
  saveTransaction(transaction: Transaction): Promise<void>;
  deleteTransaction(transaction: Transaction): Promise<void>;
  saveBudget(budget: Budget): Promise<void>;
  deleteBudget(id: string): Promise<void>;
  /** Adds last month's limits for categories that have none this month. */
  copyBudgets(from: MonthKey, to: MonthKey): Promise<void>;
  saveGoal(goal: Goal): Promise<void>;
  deleteGoal(goal: Goal): Promise<void>;
  contribute(goal: Goal, amount: number): Promise<void>;
  loadDemoData(): Promise<void>;
  removeDemoData(): Promise<void>;
}

export const FinanceContext = createContext<FinanceStore | null>(null);
