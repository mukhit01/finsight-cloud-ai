import { useTranslation } from "react-i18next";
import { ServiceError } from "../services/financeService";
import { formattersFor } from "./formatters";
import type { Language } from "./languages";

/** Translations and formatting for the current language, in one place. */
export const useLocale = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.language as Language;

  return {
    t,
    language,
    format: formattersFor(language),
    /** Readable name of a stored category or payment method. */
    label: (value: string): string =>
      t(`labels.${value}` as "labels.salary", { defaultValue: value }),
    /** Says what went wrong, in the current language. */
    errorText: (error: unknown): string =>
      error instanceof ServiceError
        ? t(`errors.${error.key}`, { key: error.detail })
        : t("errors.unknown"),
    /** A record's title. Sample records have one in every language. */
    titleOf: (record: { title: string; titleKey?: string }): string =>
      record.titleKey
        ? t(`demo.${record.titleKey}` as "demo.salary", {
            defaultValue: record.title,
          })
        : record.title,
  };
};
