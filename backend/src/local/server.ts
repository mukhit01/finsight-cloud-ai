import { createServer, type IncomingMessage } from "node:http";
import type { Analyst } from "../analysis/analyst";
import { createAnalyzeHandler } from "../analysis/handler";
import { createSummaryHandler, createTransactionsHandler } from "../handlers";
import { json, type ApiHandler, type ApiResponse } from "../http";
import type { TransactionRepository } from "../repository";

/** In AWS this is the API Gateway stage name, matching CloudFront's /api/*. */
const PREFIX = "/api";
const MAX_BODY_BYTES = 1_000_000;

const readBody = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    // Keep reading to the end so the reply can be delivered, but store no more.
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
};

const singleHeaders = (request: IncomingMessage) =>
  Object.fromEntries(
    Object.entries(request.headers).map(([name, value]) => [
      name,
      String(value),
    ]),
  );

/**
 * Stands in for API Gateway on this computer: matches the same routes and
 * calls the same handlers with the same kind of event.
 */
export const createLocalServer = (
  repository: TransactionRepository,
  analyst: Analyst,
) => {
  const transactions = createTransactionsHandler(repository);
  const summary = createSummaryHandler(repository);
  const analyze = createAnalyzeHandler(repository, analyst);
  const routes: [method: string, path: RegExp, key: string, ApiHandler][] = [
    ["GET", /^\/transactions$/, "GET /transactions", transactions],
    ["POST", /^\/transactions$/, "POST /transactions", transactions],
    [
      "DELETE",
      /^\/transactions\/(?<id>[^/]+)$/,
      "DELETE /transactions/{id}",
      transactions,
    ],
    ["GET", /^\/summary$/, "GET /summary", summary],
    ["POST", /^\/analyze$/, "POST /analyze", analyze],
  ];

  const respond = async (request: IncomingMessage): Promise<ApiResponse> => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname.startsWith(`${PREFIX}/`)) {
      const path = url.pathname.slice(PREFIX.length);
      for (const [method, pattern, routeKey, handler] of routes) {
        const match = request.method === method && pattern.exec(path);
        if (!match) continue;
        return handler({
          routeKey,
          headers: singleHeaders(request),
          pathParameters: { ...match.groups },
          queryStringParameters: Object.fromEntries(url.searchParams),
          body: await readBody(request),
          isBase64Encoded: false,
        });
      }
    }
    return json(404, { message: "Not Found" });
  };

  return createServer((request, response) => {
    respond(request)
      .catch((error: unknown) => {
        console.error(error);
        return json(500, { message: "Internal Server Error" });
      })
      .then(({ statusCode, headers, body }) => {
        response.writeHead(
          statusCode ?? 200,
          headers as Record<string, string>,
        );
        response.end(body);
      });
  });
};
