/** Each language is named in itself, so people can always find their own. */
export const LANGUAGES = [
  { code: "ru", name: "Русский" },
  { code: "kk", name: "Қазақша" },
  { code: "en", name: "English" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: Language = "ru";

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.some((language) => language.code === value);
