import type { BudgetStatus } from "../../utils/finance";

/** Colors for each status. The names are in src/locales, under "budget". */
export const BUDGET_STATUS = {
  safe: { badge: "positive", bar: "brand" },
  warning: { badge: "caution", bar: "caution" },
  exceeded: { badge: "negative", bar: "negative" },
} as const satisfies Record<BudgetStatus, object>;
