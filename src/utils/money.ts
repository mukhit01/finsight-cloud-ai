import type { Language } from "../i18n/languages";

/** Adds amounts in whole tiyn, so 0.1 + 0.2 is exactly 0.3. */
export const sumMoney = (amounts: number[]): number =>
  amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100;

/**
 * Reads what a person types: "450 000", "1 200,50" or "1200.5". In English,
 * "1,200" also means one thousand two hundred.
 */
export const parseAmount = (
  text: string,
  language: Language,
): number | null => {
  let cleaned = text.replace(/[\s₸]/g, "");
  if (language === "en" && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replaceAll(",", "");
  }
  cleaned = cleaned.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Number(cleaned);
};
