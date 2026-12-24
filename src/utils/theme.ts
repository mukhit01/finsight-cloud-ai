const KEY = "theme";

export const isDarkTheme = () =>
  document.documentElement.classList.contains("dark");

/** Uses the saved choice, or the device setting when there is none. */
export const applySavedTheme = () => {
  const saved = localStorage.getItem(KEY);
  const dark = saved
    ? saved === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
};

export const setDarkTheme = (dark: boolean) => {
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem(KEY, dark ? "dark" : "light");
};
