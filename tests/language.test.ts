import { afterEach, describe, expect, it, vi } from "vitest";

const start = async (saved?: string) => {
  const store = new Map(saved ? [["language", saved]] : []);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  });
  vi.resetModules();
  const module = await import("../src/i18n");
  return { ...module, i18n: module.default, store };
};

afterEach(() => vi.unstubAllGlobals());

describe("language choice", () => {
  it("starts in Russian on a first visit", async () => {
    const { i18n } = await start();
    expect(i18n.language).toBe("ru");
    expect(i18n.t("nav.goals")).toBe("Цели");
  });

  it("restores a saved language and ignores an unknown one", async () => {
    expect((await start("kk")).i18n.language).toBe("kk");
    expect((await start("de")).i18n.language).toBe("ru");
  });

  it("switches at once and saves the choice", async () => {
    const { i18n, changeLanguage, store } = await start();
    changeLanguage("kk");
    expect(i18n.t("nav.goals")).toBe("Мақсаттар");
    expect(store.get("language")).toBe("kk");
  });
});
