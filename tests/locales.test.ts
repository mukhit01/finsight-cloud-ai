import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EXPENSE_CATEGORIES,
  GOAL_CATEGORY,
  GOAL_PAYMENT_METHOD,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "../src/config/categories";
import i18n from "../src/i18n";
import en from "../src/locales/en.json";
import kk from "../src/locales/kk.json";
import ru from "../src/locales/ru.json";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[prefix + key, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );

const files = { ru: flatten(ru), kk: flatten(kk), en: flatten(en) };
const withoutPlural = (key: string) =>
  key.replace(/_(one|few|many|other)$/, "");
const keysOf = (entries: [string, string][]) =>
  [...new Set(entries.map(([key]) => withoutPlural(key)))].sort();

describe("translation files", () => {
  it("have the same keys", () => {
    expect(keysOf(files.ru)).toEqual(keysOf(files.en));
    expect(keysOf(files.kk)).toEqual(keysOf(files.en));
  });

  it("have every plural form their language needs", () => {
    const forms = {
      ru: ["one", "few", "many", "other"],
      kk: ["one", "other"],
      en: ["one", "other"],
    };
    for (const [language, needed] of Object.entries(forms)) {
      const keys = files[language as "ru"].map(([key]) => key);
      const plural = keys.filter((key) => withoutPlural(key) !== key);
      for (const key of new Set(plural.map(withoutPlural))) {
        for (const form of needed) expect(keys).toContain(`${key}_${form}`);
      }
    }
  });

  it("use the same placeholders and tags", () => {
    // monthTitle is month with a capital, for sentences that start with it.
    const marks = (text: string) =>
      [...new Set(text.match(/\{\{\w+\}\}|<\/?b>/g) ?? [])]
        .map((mark) => mark.replace("monthTitle", "month"))
        .sort();
    const english = new Map(
      files.en.map(([k, v]) => [withoutPlural(k), marks(v)]),
    );
    for (const [key, text] of [...files.ru, ...files.kk]) {
      expect([key, marks(text)]).toEqual([
        key,
        english.get(withoutPlural(key)),
      ]);
    }
  });

  it("leave no English in Russian or Kazakh", () => {
    for (const [key, text] of [...files.ru, ...files.kk]) {
      const visible = text.replace(
        /\{\{\w+\}\}|<\/?b>|FinSight|Google Gemini/g,
        "",
      );
      expect([key, visible.match(/[A-Za-z]+/g)]).toEqual([key, null]);
      expect([key, text.trim()]).not.toEqual([key, ""]);
    }
  });

  it("name every category and payment method", () => {
    for (const value of [
      ...INCOME_CATEGORIES,
      ...EXPENSE_CATEGORIES,
      ...PAYMENT_METHODS,
      GOAL_CATEGORY,
      GOAL_PAYMENT_METHOD,
    ]) {
      expect(en.labels).toHaveProperty([value]);
    }
  });

  it("follow Russian plural rules", () => {
    const t = i18n.getFixedT("ru");
    const count = (n: number) => t("common.transactionCount", { count: n });
    expect([1, 3, 5, 11, 21, 102].map(count)).toEqual([
      "1 операция",
      "3 операции",
      "5 операций",
      "11 операций",
      "21 операция",
      "102 операции",
    ]);
  });
});

describe("source code", () => {
  it("has no hardcoded interface text in components", () => {
    const found: string[] = [];
    for (const path of readdirSync("src", {
      recursive: true,
      encoding: "utf8",
    })) {
      if (!path.endsWith(".tsx")) continue;
      const code = readFileSync(join("src", path), "utf8").replace(
        /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
        "",
      );
      const patterns = [
        // Text on its own line between tags, or directly between tags.
        /^\s+[A-Z][a-z]+(?: [\w',.]+)*[.…]?$/gm,
        />\s*[A-Za-z][\w ',.]*<\//g,
        /\b(?:label|title|description|placeholder|aria-label|confirmLabel|submitLabel|alt)="[^"]*[A-Za-z][^"]*"/g,
      ];
      for (const pattern of patterns) {
        for (const match of code.match(pattern) ?? []) {
          found.push(`${path}: ${match.trim()}`);
        }
      }
    }
    expect(found).toEqual([]);
  });
});
