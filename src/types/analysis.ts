/* The contract of POST /analyze, shared by the interface and the backend. */
import type { Language } from "../i18n/languages";
import type { Budget, MonthKey } from "./finance";

export interface AnalyzeRequest {
  month: MonthKey;
  /** The language the analysis must be written in. */
  language: Language;
  /** That month's limits. They are kept in the browser, not in the API. */
  budgets: Pick<Budget, "category" | "limit">[];
}

export type ObservationTopic = "categories" | "changes" | "savings" | "budget";

export interface Analysis {
  month: MonthKey;
  language: Language;
  /** Income and expenses in two or three sentences. */
  summary: string;
  /** "budget" is left out when the month has no budgets. */
  observations: { topic: ObservationTopic; text: string }[];
  /** Always three. */
  recommendations: string[];
}
