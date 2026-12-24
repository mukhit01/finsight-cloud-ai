import i18n from ".";

const update = () => {
  document.documentElement.lang = i18n.language;
  document.title = i18n.t("app.title");
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", i18n.t("app.description"));
};

/** Keeps the tab title and the page's declared language in step. */
export const syncDocumentLanguage = () => {
  update();
  i18n.on("languageChanged", update);
};
