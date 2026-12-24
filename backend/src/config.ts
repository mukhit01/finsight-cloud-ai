import type { MonthKey } from "../../src/types/finance";

/**
 * There is no sign-in in this version, so everyone shares one account. The ID
 * is fixed here and is never read from a request.
 */
export const DEMO_USER_ID = "demo-user";

/** Decides which month is "now" when a request doesn't name one. */
const TIME_ZONE = "Asia/Almaty";

export const CURRENCY = "KZT";

/** The month it is now in Kazakhstan. Lambda's own clock is in UTC. */
export const currentMonth = (now = new Date()): MonthKey => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}`;
};
