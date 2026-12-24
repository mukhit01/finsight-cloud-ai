import type { Transaction } from "../types/finance";
import { request } from "./apiClient";
import { ServiceError, type FinanceService } from "./financeService";
import { localFinanceService } from "./localFinanceService";

/**
 * Transactions through the API. Budgets and goals stay in the browser, because
 * the API has no routes for them.
 */
export const apiFinanceService: FinanceService = {
  ...localFinanceService,

  async listTransactions() {
    const reply = await request<{ transactions: Transaction[] }>(
      "GET",
      "/transactions",
    );
    return reply.transactions;
  },

  async saveTransaction(transaction) {
    await request("POST", "/transactions", transaction);
  },

  async deleteTransaction(id) {
    try {
      await request("DELETE", `/transactions/${encodeURIComponent(id)}`);
    } catch (error) {
      // Already gone, perhaps from another tab. That is what was wanted.
      if (error instanceof ServiceError && error.key === "notFound") return;
      throw error;
    }
  },
};
