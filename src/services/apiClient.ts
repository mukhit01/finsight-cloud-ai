import { ServiceError, type ErrorKey } from "./financeService";

/** Same-origin by default, so CloudFront can route /api to API Gateway. */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(
  /\/$/,
  "",
);
const TIMEOUT_MS = 15_000;

/** Failures of the AI analysis have codes of their own. */
const CODES: Record<string, ErrorKey> = {
  ai_quota: "aiQuota",
  ai_timeout: "aiTimeout",
  ai_unavailable: "aiUnavailable",
  ai_invalid: "aiInvalid",
  ai_not_configured: "aiNotConfigured",
};

const codeOf = async (response: Response): Promise<string> => {
  try {
    const body = (await response.json()) as { error?: { code?: string } };
    return body.error?.code ?? "";
  } catch {
    // Not from the API itself, for example an error page from a proxy.
    return "";
  }
};

const errorFor = (status: number, code: string): ErrorKey => {
  if (Object.hasOwn(CODES, code)) return CODES[code];
  if (status === 429) return "tooMany";
  if (status === 404) return "notFound";
  if (status >= 500) return "server";
  return "rejected";
};

/** Sends a JSON request and turns every failure into a ServiceError. */
export const request = async <T>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: unknown,
  timeout = TIMEOUT_MS,
): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw new ServiceError("network");
  }
  if (!response.ok) {
    throw new ServiceError(errorFor(response.status, await codeOf(response)));
  }
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw new ServiceError("unreadable");
  }
};
