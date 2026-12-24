import { apiFinanceService } from "./apiFinanceService";
import type { FinanceService } from "./financeService";
import { localFinanceService } from "./localFinanceService";

/**
 * Transactions come from the API. Set VITE_DATA_SOURCE=local to keep them in
 * this browser instead and run without a backend.
 */
export const financeService: FinanceService =
  import.meta.env.VITE_DATA_SOURCE === "local"
    ? localFinanceService
    : apiFinanceService;
