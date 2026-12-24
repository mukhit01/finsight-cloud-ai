import { kk as kazakh } from "date-fns/locale/kk";
import en from "../locales/en.json";
import kk from "../locales/kk.json";
import ru from "../locales/ru.json";
import type { DateKey, MonthKey } from "../types/finance";
import { fromDateKey } from "../utils/date";
import type { Language } from "./languages";

/*
 * Chrome reports Kazakh as supported by Intl but has no Kazakh data: it returns
 * "2026 M12", "Sat" and English digit grouping. So Kazakh names come from
 * date-fns, and Kazakh numbers use the Russian rules, which are the same
 * (a space between thousands and a decimal comma).
 */
const NUMBER_LOCALE: Record<Language, string> = {
  ru: "ru-RU",
  kk: "ru-RU",
  en: "en-GB",
};

// Read directly, so the backend can use these formatters without React.
const UNITS = { ru: ru.units, kk: kk.units, en: en.units };

interface DateNames {
  month: (date: Date) => string;
  monthShort: (date: Date) => string;
  monthYear: (date: Date) => string;
  day: (date: Date) => string;
  weekday: (date: Date) => string;
}

type MonthIndex = Parameters<typeof kazakh.localize.month>[0];
type DayIndex = Parameters<typeof kazakh.localize.day>[0];

const kazakhMonth = (date: Date, width: "wide" | "abbreviated") =>
  kazakh.localize.month(date.getMonth() as MonthIndex, { width });

const kazakhNames: DateNames = {
  month: (date) => kazakhMonth(date, "wide"),
  monthShort: (date) => kazakhMonth(date, "abbreviated"),
  monthYear: (date) => `${date.getFullYear()} ж. ${kazakhMonth(date, "wide")}`,
  day: (date) =>
    `${date.getFullYear()} ж. ${date.getDate()} ${kazakhMonth(date, "abbreviated")}.`,
  weekday: (date) =>
    kazakh.localize.day(date.getDay() as DayIndex, { width: "abbreviated" }),
};

const intlNames = (locale: string): DateNames => {
  const using = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, options);
    return (date: Date) => formatter.format(date);
  };
  return {
    month: using({ month: "long" }),
    monthShort: using({ month: "short" }),
    monthYear: using({ month: "long", year: "numeric" }),
    day: using({ day: "numeric", month: "short", year: "numeric" }),
    weekday: using({ weekday: "short" }),
  };
};

const MISSING = "—";

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);
const withMinus = (text: string) => text.replace("-", "\u2212");

const create = (language: Language) => {
  const locale = NUMBER_LOCALE[language];
  const names = language === "kk" ? kazakhNames : intlNames(locale);
  const units = UNITS[language];

  const currency = (options: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "KZT",
      currencyDisplay: "narrowSymbol",
      ...options,
    });
  // Tiyn appear only when there are any.
  const whole = { minimumFractionDigits: 0, maximumFractionDigits: 0 };
  const plain = [currency(whole), currency({})];
  const signed = [
    currency({ ...whole, signDisplay: "exceptZero" }),
    currency({ signDisplay: "exceptZero" }),
  ];
  const format = ([rounded, exact]: Intl.NumberFormat[], value: number) => {
    if (!Number.isFinite(value)) return MISSING;
    // Adding 0 turns a rounded -0 into 0.
    const amount = Math.round(value * 100) / 100 + 0;
    return withMinus(
      (Number.isInteger(amount) ? rounded : exact).format(amount),
    );
  };

  const decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const separator = language === "en" ? "" : "\u00A0";

  return {
    /** "1 234 567 ₸", or "₸1,234,567" in English. */
    money: (value: number) => format(plain, value),
    /** The same with a plus sign on money coming in. */
    signedMoney: (value: number) => format(signed, value),
    /** Short form for chart axes: "450 тыс.", "450 мың", "450K". */
    compact: (value: number) => {
      const size = Math.abs(value);
      const [divisor, unit] =
        size >= 1_000_000
          ? [1_000_000, units.million]
          : size >= 1_000
            ? [1_000, units.thousand]
            : [1, ""];
      const number = withMinus(decimal.format(value / divisor));
      return unit ? number + separator + unit : number;
    },
    /** Takes 12.3 for 12.3%. Null means there was nothing to divide by. */
    percent: (value: number | null) => {
      if (value === null || !Number.isFinite(value)) return MISSING;
      const text = withMinus(percent.format(value / 100));
      // Kazakh writes the sign without a space.
      return language === "kk" ? text.replace(/\s/g, "") : text;
    },
    /** How an amount is written in an input, without grouping. */
    amountInput: (value: number) =>
      language === "en" ? String(value) : String(value).replace(".", ","),

    /** "23 дек. 2026 г." */
    day: (key: DateKey) => names.day(fromDateKey(key)),
    /** "ср, 23" */
    weekday: (key: DateKey) => {
      const date = fromDateKey(key);
      return `${names.weekday(date)}, ${date.getDate()}`;
    },
    /** "декабрь 2026 г.", for use inside a sentence. */
    month: (key: MonthKey) => names.monthYear(fromDateKey(`${key}-01`)),
    /** "Декабрь 2026 г.", for use on its own. */
    monthTitle: (key: MonthKey) =>
      capitalize(names.monthYear(fromDateKey(`${key}-01`))),
    /** "декабрь", for use inside a sentence. */
    monthName: (key: MonthKey) => names.month(fromDateKey(`${key}-01`)),
    /** "Декабрь", for use at the start of a sentence. */
    monthNameTitle: (key: MonthKey) =>
      capitalize(names.month(fromDateKey(`${key}-01`))),
    /** "дек." */
    monthShort: (key: MonthKey) => names.monthShort(fromDateKey(`${key}-01`)),
  };
};

export type Formatters = ReturnType<typeof create>;

const cache = new Map<Language, Formatters>();

export const formattersFor = (language: Language): Formatters => {
  const existing = cache.get(language);
  if (existing) return existing;
  const created = create(language);
  cache.set(language, created);
  return created;
};
