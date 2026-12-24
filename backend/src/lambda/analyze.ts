import { SSMClient } from "@aws-sdk/client-ssm";
import { createSsmKeyProvider } from "../analysis/apiKey";
import { createGeminiAnalyst } from "../analysis/gemini";
import { createAnalyzeHandler } from "../analysis/handler";
import { repository } from "./repository";

const parameterName = process.env.GEMINI_KEY_PARAMETER;
if (!parameterName) throw new Error("GEMINI_KEY_PARAMETER is not set.");

const ssm = new SSMClient({
  maxAttempts: 2,
  requestHandler: { connectionTimeout: 1000, requestTimeout: 2000 },
});

export const handler = createAnalyzeHandler(
  repository,
  createGeminiAnalyst({
    getApiKey: createSsmKeyProvider(ssm, parameterName),
    model: process.env.GEMINI_MODEL || undefined,
  }),
);
