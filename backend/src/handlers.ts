import { newestFirst } from "../../src/utils/finance";
import { currentMonth, DEMO_USER_ID } from "./config";
import { HttpError, json, noContent, readJson, routed } from "./http";
import type { TransactionRepository } from "./repository";
import { buildSummary } from "./summary";
import { parseId, parseMonth, parseTransaction } from "./validation";

/** Handles every /transactions route. */
export const createTransactionsHandler = (repository: TransactionRepository) =>
  routed({
    "GET /transactions": async () =>
      json(200, {
        transactions: newestFirst(await repository.list(DEMO_USER_ID)),
      }),

    "POST /transactions": async (event) => {
      const transaction = parseTransaction(readJson(event));
      const result = await repository.save(DEMO_USER_ID, transaction);
      return json(result === "created" ? 201 : 200, { transaction });
    },

    "DELETE /transactions/{id}": async (event) => {
      const id = parseId(event.pathParameters?.id);
      if (!(await repository.remove(DEMO_USER_ID, id))) {
        throw new HttpError(
          404,
          "transaction_not_found",
          "There is no transaction with this ID.",
        );
      }
      return noContent();
    },
  });

/** Handles GET /summary, with an optional ?month=YYYY-MM. */
export const createSummaryHandler = (repository: TransactionRepository) =>
  routed({
    "GET /summary": async (event) => {
      const asked = event.queryStringParameters?.month;
      const month = asked === undefined ? currentMonth() : parseMonth(asked);
      return json(
        200,
        buildSummary(await repository.list(DEMO_USER_ID), month),
      );
    },
  });
