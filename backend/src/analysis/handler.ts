import type { Analysis } from "../../../src/types/analysis";
import { inMonth } from "../../../src/utils/finance";
import { currentMonth, DEMO_USER_ID } from "../config";
import { HttpError, json, readJson, routed } from "../http";
import type { TransactionRepository } from "../repository";
import { parseAnalyzeRequest } from "../validation";
import { AnalystError, type AnalysisFailure, type Analyst } from "./analyst";
import { buildFacts } from "./facts";

const FAILURES: Record<
  AnalysisFailure,
  [status: number, code: string, message: string]
> = {
  not_configured: [503, "ai_not_configured", "AI analysis is not set up."],
  quota: [429, "ai_quota", "The AI service's request limit was reached."],
  timeout: [504, "ai_timeout", "The AI service took too long to answer."],
  unavailable: [502, "ai_unavailable", "The AI service is not available."],
  invalid_response: [
    502,
    "ai_invalid",
    "The AI service's answer was unusable.",
  ],
};

/** Handles POST /analyze. */
export const createAnalyzeHandler = (
  repository: TransactionRepository,
  analyst: Analyst,
) =>
  routed({
    "POST /analyze": async (event) => {
      const request = parseAnalyzeRequest(readJson(event));
      const { month, language } = request;
      const transactions = await repository.list(DEMO_USER_ID);
      if (inMonth(transactions, month).length === 0) {
        throw new HttpError(
          422,
          "nothing_to_analyze",
          "This month has no transactions.",
        );
      }
      const facts = buildFacts(transactions, request, currentMonth());
      try {
        const analysis: Analysis = {
          month,
          language,
          ...(await analyst(facts, language)),
        };
        return json(200, analysis);
      } catch (error) {
        if (!(error instanceof AnalystError)) throw error;
        console.error(`AI analysis failed: ${error.failure}, ${error.detail}`);
        throw new HttpError(...FAILURES[error.failure]);
      }
    },
  });
