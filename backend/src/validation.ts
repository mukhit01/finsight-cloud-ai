import { randomUUID } from "node:crypto";
import {
  categoriesFor,
  EXPENSE_CATEGORIES,
  GOAL_PAYMENT_METHOD,
  PAYMENT_METHODS,
} from "../../src/config/categories";
import { isLanguage } from "../../src/i18n/languages";
import type { AnalyzeRequest } from "../../src/types/analysis";
import type {
  MonthKey,
  Transaction,
  TransactionType,
} from "../../src/types/finance";
import { isDateKey } from "../../src/utils/date";
import { HttpError, type FieldErrors } from "./http";

const TYPES: TransactionType[] = ["Income", "Expense", "Goal"];
const ID = /^[A-Za-z0-9._-]{1,100}$/;
const TITLE_KEY = /^[A-Za-z]{1,40}$/;
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

const MAX_AMOUNT = 1_000_000_000_000;
const MAX_TITLE = 200;
const MAX_NOTE = 1000;

const isText = (value: unknown): value is string => typeof value === "string";

const isAmount = (value: unknown): value is number =>
  typeof value === "number" &&
  value > 0 &&
  value <= MAX_AMOUNT &&
  // No fractions of a tiyn.
  Number(value.toFixed(2)) === value;

const isTimestamp = (value: unknown): value is string =>
  isText(value) &&
  TIMESTAMP.test(value) &&
  isDateKey(value.slice(0, 10)) &&
  !Number.isNaN(Date.parse(value));

/**
 * Checks a transaction sent by a client and returns it with only the known
 * fields. `id` and `createdAt` may be left out together for a new one.
 */
export const parseTransaction = (input: unknown): Transaction => {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new HttpError(
      400,
      "invalid_transaction",
      "Send a transaction as a JSON object.",
    );
  }
  const raw = input as Record<string, unknown>;
  const errors: FieldErrors = {};
  const check = (field: string, valid: boolean, message: string) => {
    if (!valid) errors[field] = message;
  };

  const type = TYPES.find((known) => known === raw.type);
  const title = isText(raw.title) ? raw.title.trim() : "";
  const note = raw.note ?? "";
  const isNew = raw.id === undefined;

  check(
    "id",
    isNew || (isText(raw.id) && ID.test(raw.id)),
    "Use up to 100 letters, digits, dots, hyphens or underscores.",
  );
  check(
    "createdAt",
    isTimestamp(raw.createdAt) || (isNew && raw.createdAt === undefined),
    "Must be a UTC timestamp such as 2026-12-01T09:00:00.000Z.",
  );
  check("type", type !== undefined, `Must be one of: ${TYPES.join(", ")}.`);
  check(
    "amount",
    isAmount(raw.amount),
    `Must be a number above 0 and up to ${MAX_AMOUNT}, with at most 2 decimals.`,
  );
  check(
    "title",
    title.length > 0 && title.length <= MAX_TITLE,
    `Must be 1 to ${MAX_TITLE} characters.`,
  );
  check(
    "titleKey",
    raw.titleKey === undefined ||
      (isText(raw.titleKey) && TITLE_KEY.test(raw.titleKey)),
    "Must be up to 40 letters.",
  );
  check(
    "note",
    isText(note) && note.length <= MAX_NOTE,
    `Must be text of up to ${MAX_NOTE} characters.`,
  );
  check(
    "date",
    isText(raw.date) && isDateKey(raw.date),
    "Must be a real date such as 2026-12-01.",
  );
  if (type) {
    const categories = categoriesFor(type);
    const methods = type === "Goal" ? [GOAL_PAYMENT_METHOD] : PAYMENT_METHODS;
    check(
      "category",
      categories.some((known) => known === raw.category),
      `For ${type}, must be one of: ${categories.join(", ")}.`,
    );
    check(
      "paymentMethod",
      methods.some((known) => known === raw.paymentMethod),
      `For ${type}, must be one of: ${methods.join(", ")}.`,
    );
    check(
      "goalId",
      type === "Goal"
        ? isText(raw.goalId) && ID.test(raw.goalId)
        : raw.goalId === undefined,
      "Is required for Goal and not allowed for other types.",
    );
  }

  if (Object.keys(errors).length > 0) {
    throw new HttpError(
      400,
      "invalid_transaction",
      "Some fields are missing or invalid.",
      errors,
    );
  }

  const valid = raw as unknown as Transaction;
  return {
    id: valid.id ?? randomUUID(),
    type: valid.type,
    amount: valid.amount,
    category: valid.category,
    title,
    ...(valid.titleKey && { titleKey: valid.titleKey }),
    note: note as string,
    paymentMethod: valid.paymentMethod,
    date: valid.date,
    createdAt: valid.createdAt ?? new Date().toISOString(),
    ...(valid.goalId && { goalId: valid.goalId }),
  };
};

export const parseId = (id: string | undefined): string => {
  if (!id || !ID.test(id)) {
    throw new HttpError(400, "invalid_id", "The transaction ID is not valid.");
  }
  return id;
};

export const parseMonth = (month: string): MonthKey => {
  if (!isDateKey(`${month}-01`)) {
    throw new HttpError(
      400,
      "invalid_month",
      "The month must look like 2026-12.",
    );
  }
  return month;
};

const isLimit = (
  value: unknown,
): value is AnalyzeRequest["budgets"][number] => {
  if (typeof value !== "object" || value === null) return false;
  const { category, limit } = value as Record<string, unknown>;
  return (
    EXPENSE_CATEGORIES.some((known) => known === category) && isAmount(limit)
  );
};

/** Checks a request for an analysis. `budgets` may be left out. */
export const parseAnalyzeRequest = (input: unknown): AnalyzeRequest => {
  const raw = (input ?? {}) as Record<string, unknown>;
  const { month, language, budgets = [] } = raw;
  const errors: FieldErrors = {};
  if (!isText(month) || !isDateKey(`${month}-01`)) {
    errors.month = "Must look like 2026-12.";
  }
  if (!isLanguage(language)) errors.language = "Must be ru, kk or en.";
  if (
    !Array.isArray(budgets) ||
    !budgets.every(isLimit) ||
    new Set(budgets.map((b) => b.category)).size !== budgets.length
  ) {
    errors.budgets =
      "Must list a known expense category and a limit above 0, once each.";
  }
  if (Object.keys(errors).length > 0) {
    throw new HttpError(
      400,
      "invalid_request",
      "Some fields are missing or invalid.",
      errors,
    );
  }
  return {
    month: month as MonthKey,
    language: language as AnalyzeRequest["language"],
    budgets: (budgets as AnalyzeRequest["budgets"]).map(
      ({ category, limit }) => ({ category, limit }),
    ),
  };
};
