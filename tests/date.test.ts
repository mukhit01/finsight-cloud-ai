import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  daysInMonth,
  fromDateKey,
  isDateKey,
  lastMonths,
  toDateKey,
  toMonthKey,
} from "../src/utils/date";

describe("dates", () => {
  it("uses the local day just after midnight on the 1st", () => {
    const date = new Date(2026, 2, 1, 0, 30);
    expect(toDateKey(date)).toBe("2026-03-01");
    expect(toMonthKey(date)).toBe("2026-03");
  });

  it("uses the local day just before midnight on the last day", () => {
    expect(toDateKey(new Date(2026, 11, 31, 23, 30))).toBe("2026-12-31");
  });

  it("reads and writes the same day", () => {
    expect(toDateKey(fromDateKey("2026-01-01"))).toBe("2026-01-01");
  });

  it("moves month by month without skipping any", () => {
    let month = toMonthKey(new Date(2026, 0, 31));
    const seen = [month];
    for (let i = 0; i < 12; i++) seen.push((month = addMonths(month, 1)));
    expect(seen).toEqual(lastMonths("2027-01", 13));
    expect(addMonths("2026-03", -1)).toBe("2026-02");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("handles month lengths and day steps", () => {
    expect(daysInMonth("2028-02")).toBe(29);
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("rejects impossible dates", () => {
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("")).toBe(false);
    expect(isDateKey("2026-02-28")).toBe(true);
  });
});
