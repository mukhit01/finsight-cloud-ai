import { describe, expect, it } from "vitest";
import { formattersFor } from "../src/i18n/formatters";
import { parseAmount, sumMoney } from "../src/utils/money";

const plain = (text: string) => text.replace(/[\u00A0\u202F]/g, " ");
const ru = formattersFor("ru");
const kk = formattersFor("kk");
const en = formattersFor("en");

describe("money", () => {
  it("shows tenge in each language", () => {
    for (const format of [ru, kk]) {
      expect(plain(format.money(1234567))).toBe("1 234 567 ₸");
      expect(plain(format.money(1234.5))).toBe("1 234,50 ₸");
      expect(plain(format.money(-450000))).toBe("−450 000 ₸");
      expect(plain(format.signedMoney(5000))).toBe("+5 000 ₸");
    }
    expect(en.money(1234567)).toBe("₸1,234,567");
    expect(en.money(1234.5)).toBe("₸1,234.50");
    expect(en.signedMoney(-5000)).toBe("−₸5,000");
    expect(plain(ru.money(-0.001))).toBe("0 ₸");
  });

  it("never shows NaN", () => {
    for (const format of [ru, kk, en]) {
      expect(format.money(NaN)).toBe("—");
      expect(format.percent(null)).toBe("—");
      expect(format.percent(NaN)).toBe("—");
      expect(format.percent(Infinity)).toBe("—");
    }
  });

  it("formats percentages and axis labels", () => {
    expect([ru, kk, en].map((f) => plain(f.percent(12.34)))).toEqual([
      "12,3 %",
      "12,3%",
      "12.3%",
    ]);
    expect([ru, kk, en].map((f) => plain(f.compact(450000)))).toEqual([
      "450 тыс.",
      "450 мың",
      "450K",
    ]);
    expect([ru, kk, en].map((f) => plain(f.compact(1250000)))).toEqual([
      "1,3 млн",
      "1,3 млн",
      "1.3M",
    ]);
    expect(ru.compact(0)).toBe("0");
  });

  it("adds without floating point drift", () => {
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
    expect(sumMoney([])).toBe(0);
  });

  it("reads typed amounts and refuses anything else", () => {
    expect(parseAmount("450 000", "ru")).toBe(450000);
    expect(parseAmount("1200,5", "kk")).toBe(1200.5);
    expect(parseAmount("12 ₸", "ru")).toBe(12);
    expect(parseAmount("₸1,234,567.50", "en")).toBe(1234567.5);
    for (const bad of ["", "-5", "abc", "1.234", "1,234", "1e5", "1,2,3"]) {
      expect(parseAmount(bad, "ru")).toBeNull();
    }
  });

  it("puts amounts in inputs in a form it can read back", () => {
    expect(ru.amountInput(1200.5)).toBe("1200,5");
    expect(parseAmount(ru.amountInput(1200.5), "ru")).toBe(1200.5);
    expect(parseAmount(en.amountInput(1200.5), "en")).toBe(1200.5);
  });
});

describe("dates", () => {
  it("writes days and months in each language", () => {
    const days = [ru, kk, en].map((f) => plain(f.day("2026-12-01")));
    expect(days).toEqual(["1 дек. 2026 г.", "2026 ж. 1 жел.", "1 Dec 2026"]);
    const months = [ru, kk, en].map((f) => plain(f.monthTitle("2026-12")));
    expect(months).toEqual([
      "Декабрь 2026 г.",
      "2026 ж. желтоқсан",
      "December 2026",
    ]);
    expect([ru, kk, en].map((f) => f.weekday("2026-12-05"))).toEqual([
      "сб, 5",
      "сб, 5",
      "Sat, 5",
    ]);
  });

  it("names all twelve months in Kazakh", () => {
    const names = Array.from({ length: 12 }, (_, i) =>
      kk.monthName(`2026-${String(i + 1).padStart(2, "0")}`),
    );
    expect(names.join(" ")).toBe(
      "қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан",
    );
  });
});
