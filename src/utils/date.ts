import type { DateKey, MonthKey } from "../types/finance";

/*
 * Days and months are handled as plain "YYYY-MM-DD" / "YYYY-MM" strings built
 * from local calendar parts. Going through toISOString() or
 * new Date("YYYY-MM-DD") would use UTC and shift dates near midnight.
 */

const pad = (value: number) => String(value).padStart(2, "0");

export const toDateKey = (date: Date): DateKey =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const toMonthKey = (date: Date): MonthKey => toDateKey(date).slice(0, 7);

export const monthOf = (date: DateKey): MonthKey => date.slice(0, 7);

/** Local midnight of a calendar day. */
export const fromDateKey = (key: DateKey): Date => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

/** True only for real calendar days: "2026-02-30" is rejected. */
export const isDateKey = (key: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(key) && toDateKey(fromDateKey(key)) === key;

/** Moves by whole months. Works on the month alone, so the 31st can't skip one. */
export const addMonths = (month: MonthKey, count: number): MonthKey => {
  const [year, index] = month.split("-").map(Number);
  return toMonthKey(new Date(year, index - 1 + count, 1));
};

export const addDays = (key: DateKey, count: number): DateKey => {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + count);
  return toDateKey(date);
};

export const daysInMonth = (month: MonthKey): number => {
  const [year, index] = month.split("-").map(Number);
  return new Date(year, index, 0).getDate();
};

/** The last `count` months, oldest first, ending with `end`. */
export const lastMonths = (end: MonthKey, count: number): MonthKey[] =>
  Array.from({ length: count }, (_, i) => addMonths(end, i - count + 1));
