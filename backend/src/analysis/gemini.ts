import type { ObservationTopic } from "../../../src/types/analysis";
import { AnalystError, type Analyst, type ApiKeyProvider } from "./analyst";
import { instructionFor, schemaFor } from "./prompt";
import { parseReply } from "./reply";

/** Google's recommended general model as of December 2026. */
export const DEFAULT_MODEL = "gemini-helium";

/** Below API Gateway's 30-second limit, so the caller gets a clear answer. */
const TIMEOUT_MS = 22_000;

const API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";

interface Interaction {
  status?: string;
  steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
}

/** A short code such as "quota_exceeded", but never Google's full message. */
const errorCode = async (response: Response): Promise<string> => {
  try {
    const body = JSON.stringify(await response.json());
    const code = /"(?:reason|code)":"([A-Za-z_]{1,60})"/.exec(body)?.[1];
    return code ?? "no code";
  } catch {
    return "unreadable error";
  }
};

const failureFor = (status: number, code: string) => {
  if (status === 429) return "quota";
  if (status === 408 || status === 504) return "timeout";
  // A wrong key, an unpaid or blocked project, or an unknown model. Google
  // reports a wrong key as 400.
  if ([401, 402, 403, 404].includes(status) || code.startsWith("API_KEY")) {
    return "not_configured";
  }
  return "unavailable";
};

const outputOf = (interaction: Interaction): string => {
  if (interaction?.status !== "completed") {
    throw new AnalystError("invalid_response", "the reply is not complete");
  }
  return (interaction.steps ?? [])
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => (part.type === "text" ? (part.text ?? "") : ""))
    .join("");
};

export const createGeminiAnalyst = ({
  getApiKey,
  model = DEFAULT_MODEL,
  timeout = TIMEOUT_MS,
}: {
  getApiKey: ApiKeyProvider;
  model?: string;
  timeout?: number;
}): Analyst => {
  /** Sends one request. There are no retries: each would use up quota. */
  const ask = async (apiKey: string, body: unknown): Promise<Interaction> => {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Api-Revision": API_REVISION,
          // In a header, because addresses end up in logs.
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(timeout),
      });
      if (!response.ok) {
        const code = await errorCode(response);
        throw new AnalystError(
          failureFor(response.status, code),
          `Gemini answered ${response.status} (${code})`,
        );
      }
      return (await response.json()) as Interaction;
    } catch (error) {
      if (error instanceof AnalystError) throw error;
      // Only the kind of error is kept: its message could quote the request.
      const name = error instanceof Error ? error.name : "unknown error";
      if (name === "TimeoutError") {
        throw new AnalystError("timeout", `no answer within ${timeout} ms`);
      }
      if (name === "SyntaxError") {
        throw new AnalystError("invalid_response", "the body is not JSON");
      }
      throw new AnalystError("unavailable", `request failed (${name})`);
    }
  };

  return async (facts, language) => {
    const apiKey = (await getApiKey()).trim();
    if (!/^[\w.-]+$/.test(apiKey)) {
      throw new AnalystError("not_configured", "the API key is malformed");
    }
    const topics: ObservationTopic[] = ["categories", "changes", "savings"];
    if (facts.budgets) topics.push("budget");

    const interaction = await ask(apiKey, {
      model,
      system_instruction: instructionFor(language),
      input: JSON.stringify(facts),
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: schemaFor(topics),
      },
      // Describing ready figures needs little reasoning, and this is faster.
      generation_config: { thinking_level: "low", max_output_tokens: 8192 },
      // Google keeps requests by default.
      store: false,
    });
    return parseReply(outputOf(interaction), topics, language);
  };
};
