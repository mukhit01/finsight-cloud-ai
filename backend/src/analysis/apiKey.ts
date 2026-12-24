import { GetParameterCommand, type SSMClient } from "@aws-sdk/client-ssm";
import { AnalystError, type ApiKeyProvider } from "./analyst";

const KEEP_FOR_MS = 10 * 60 * 1000;

/**
 * Reads the key from an SSM SecureString. It is kept in memory for ten minutes,
 * so most requests skip the lookup and a replaced key is still picked up.
 */
export const createSsmKeyProvider = (
  client: SSMClient,
  parameterName: string,
): ApiKeyProvider => {
  let saved: { value: string; until: number } | undefined;

  return async () => {
    if (saved && Date.now() < saved.until) return saved.value;
    let value: string | undefined;
    try {
      const { Parameter } = await client.send(
        new GetParameterCommand({ Name: parameterName, WithDecryption: true }),
      );
      value = Parameter?.Value;
    } catch (error) {
      const name = error instanceof Error ? error.name : "unknown error";
      throw new AnalystError("not_configured", `SSM lookup failed (${name})`);
    }
    if (!value) throw new AnalystError("not_configured", "the key is empty");
    saved = { value, until: Date.now() + KEEP_FOR_MS };
    return value;
  };
};

/** For local development, where the key comes from backend/.env. */
export const envKeyProvider: ApiKeyProvider = async () => {
  const value = process.env.GEMINI_API_KEY;
  if (!value) {
    throw new AnalystError("not_configured", "GEMINI_API_KEY is not set");
  }
  return value;
};
