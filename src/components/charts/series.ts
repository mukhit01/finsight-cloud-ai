/**
 * The color of every series. Its name is in src/locales, under "series". Marks and legends both read from here,
 * so a legend can't drift from what is drawn.
 */
export const SERIES = {
  income: { color: "var(--series-income)" },
  expenses: { color: "var(--series-expenses)" },
  goals: { color: "var(--series-goals)" },
  left: { color: "var(--series-left)" },
} as const;

export type SeriesKey = keyof typeof SERIES;
