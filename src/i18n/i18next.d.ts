import type en from "../locales/en.json";

/* Checks every translation key at build time against the English file. */
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}
