import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from "aws-lambda";

/** The parts of an API Gateway HTTP API event (payload 2.0) that are used. */
export type ApiEvent = Pick<APIGatewayProxyEventV2, "routeKey"> &
  Partial<
    Pick<
      APIGatewayProxyEventV2,
      | "body"
      | "headers"
      | "isBase64Encoded"
      | "pathParameters"
      | "queryStringParameters"
    >
  >;

export type ApiResponse = APIGatewayProxyStructuredResultV2;
export type ApiHandler = (event: ApiEvent) => Promise<ApiResponse>;

/** Problems found in a request, by field name. */
export type FieldErrors = Record<string, string>;

/** A failure the caller should be told about. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: FieldErrors;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: FieldErrors,
  ) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const json = (statusCode: number, body: unknown): ApiResponse => ({
  statusCode,
  headers: {
    "content-type": "application/json; charset=utf-8",
    // Financial data must never be served from a CloudFront or browser cache.
    "cache-control": "no-store",
  },
  body: JSON.stringify(body),
});

export const noContent = (): ApiResponse => ({
  statusCode: 204,
  headers: { "cache-control": "no-store" },
});

const MAX_BODY_BYTES = 10_000;

export const readJson = (event: ApiEvent): unknown => {
  const type = event.headers?.["content-type"] ?? "";
  if (!/^application\/json\b/i.test(type)) {
    throw new HttpError(
      415,
      "unsupported_media_type",
      "Send the body as application/json.",
    );
  }
  const body = Buffer.from(
    event.body ?? "",
    event.isBase64Encoded ? "base64" : "utf8",
  );
  if (body.length > MAX_BODY_BYTES) {
    throw new HttpError(
      413,
      "body_too_large",
      "The request body is too large.",
    );
  }
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new HttpError(400, "invalid_json", "The body is not valid JSON.");
  }
};

/**
 * Picks the handler for a route and turns errors into responses. Unexpected
 * errors are logged, and the caller learns only that something failed.
 */
export const routed =
  (routes: Record<string, ApiHandler>): ApiHandler =>
  async (event) => {
    try {
      const handler = routes[event.routeKey];
      if (!handler) {
        throw new HttpError(404, "route_not_found", "There is no such route.");
      }
      return await handler(event);
    } catch (error) {
      if (error instanceof HttpError) {
        const { code, message, fields } = error;
        return json(error.status, { error: { code, message, fields } });
      }
      console.error(`${event.routeKey} failed`, error);
      return json(500, {
        error: { code: "internal", message: "Something went wrong." },
      });
    }
  };
