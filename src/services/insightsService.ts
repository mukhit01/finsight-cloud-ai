import type { Analysis, AnalyzeRequest } from "../types/analysis";
import { request } from "./apiClient";

/** The AI can take a while, so allow longer than for other requests. */
const TIMEOUT_MS = 30_000;

/** The analysis reads transactions from the API, so it needs the API. */
export const insightsEnabled = import.meta.env.VITE_DATA_SOURCE !== "local";

/**
 * Asks for an analysis of one month. The backend calculates every figure from
 * the stored transactions; only the limits, which it doesn't have, are sent.
 */
export const requestInsights = ({
  month,
  language,
  budgets,
}: AnalyzeRequest): Promise<Analysis> =>
  request<Analysis>(
    "POST",
    "/analyze",
    {
      month,
      language,
      budgets: budgets.map(({ category, limit }) => ({ category, limit })),
    },
    TIMEOUT_MS,
  );
