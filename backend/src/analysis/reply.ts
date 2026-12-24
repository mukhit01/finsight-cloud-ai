import type { Language } from "../../../src/i18n/languages";
import type { Analysis, ObservationTopic } from "../../../src/types/analysis";
import { AnalystError } from "./analyst";

const MAX_LENGTH = 900;

const invalid = (detail: string) =>
  new AnalystError("invalid_response", detail);

const readText = (value: unknown, field: string): string => {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw invalid(`${field} is missing or empty`);
  if (text.length > MAX_LENGTH) throw invalid(`${field} is too long`);
  return text;
};

const count = (text: string, letters: RegExp) =>
  text.match(letters)?.length ?? 0;

/** Kazakh Cyrillic has letters that Russian doesn't. */
const isWrittenIn = (text: string, language: Language) => {
  const cyrillic = count(text, /[\u0400-\u04FF]/g);
  const latin = count(text, /[A-Za-z]/g);
  const kazakh = count(text, /[әғқңөұүһі]/gi);
  if (language === "en") return latin > cyrillic;
  return cyrillic > latin && (language === "kk") === kazakh > 0;
};

/**
 * Words for financial products. The instruction forbids them, and this is the
 * safety net: suggestions that still mention one are never shown.
 */
const PRODUCTS =
  /\b(invest|securit(y|ies)\b|stock market|stocks\b|bonds?\b|crypto|bitcoin|loans?\b|credit|mortgage|deposits?\b|insurance)|инвест|ценн\S* бумаг|криптовалют|биткоин|кредит|микроза[йе]м|облигаци|депозит|банковск\S* вклад|(?<![а-яё])страхов|ипотек|бағалы қағаз|несие|сақтандыру/i;

/** Checks a reply from the AI and turns it into the parts of an analysis. */
export const parseReply = (
  reply: string,
  topics: ObservationTopic[],
  language: Language,
): Omit<Analysis, "month" | "language"> => {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(reply) as Record<string, unknown>;
  } catch {
    throw invalid("the reply is not JSON");
  }
  if (typeof raw !== "object" || raw === null) {
    throw invalid("the reply is not an object");
  }

  const summary = readText(raw.summary, "summary");
  const observations = topics.map((topic) => ({
    topic,
    text: readText(raw[topic], topic),
  }));
  if (!Array.isArray(raw.recommendations) || raw.recommendations.length !== 3) {
    throw invalid("there are not exactly three recommendations");
  }
  const recommendations = raw.recommendations.map((item, i) =>
    readText(item, `recommendation ${i + 1}`),
  );
  if (new Set(recommendations).size !== 3) {
    throw invalid("recommendations repeat");
  }

  const everything = [
    summary,
    ...observations.map((o) => o.text),
    ...recommendations,
  ].join(" ");
  if (!isWrittenIn(everything, language)) {
    throw invalid(`the reply is not in ${language}`);
  }
  if (recommendations.some((item) => PRODUCTS.test(item))) {
    throw invalid("a recommendation mentions a financial product");
  }
  return { summary, observations, recommendations };
};
