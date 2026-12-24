import type { Analysis, AnalyzeRequest } from "../../../src/types/analysis";
import type { Facts } from "./facts";

export type AnalysisFailure =
  | "not_configured"
  | "quota"
  | "timeout"
  | "unavailable"
  | "invalid_response";

/**
 * Why no analysis could be made. `detail` goes to the log, so it must never
 * hold the API key, the request, or anything the AI wrote.
 */
export class AnalystError extends Error {
  readonly failure: AnalysisFailure;
  readonly detail: string;

  constructor(failure: AnalysisFailure, detail: string) {
    super(`${failure}: ${detail}`);
    this.name = "AnalystError";
    this.failure = failure;
    this.detail = detail;
  }
}

/** Writes about figures that are already calculated. It sees nothing else. */
export type Analyst = (
  facts: Facts,
  language: AnalyzeRequest["language"],
) => Promise<Omit<Analysis, "month" | "language">>;

/** Gets the Gemini API key. Fails with "not_configured" if there is none. */
export type ApiKeyProvider = () => Promise<string>;
