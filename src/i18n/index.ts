import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json";
import kk from "../locales/kk.json";
import ru from "../locales/ru.json";
import {
  DEFAULT_LANGUAGE,
  isLanguage,
  LANGUAGES,
  type Language,
} from "./languages";

const STORAGE_KEY = "language";

/** The saved choice, or Russian on a first visit. */
const savedLanguage = (): Language => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
};

void i18n.use(initReactI18next).init({
  resources: {
    ru: { translation: ru },
    kk: { translation: kk },
    en: { translation: en },
  },
  lng: savedLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map((language) => language.code),
  nsSeparator: false,
  // React already escapes text.
  interpolation: { escapeValue: false },
  initAsync: false,
});

/** Switches the interface at once and remembers the choice. */
export const changeLanguage = (language: Language) => {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Without storage the choice still applies until the page is closed.
  }
  void i18n.changeLanguage(language);
};

export default i18n;
