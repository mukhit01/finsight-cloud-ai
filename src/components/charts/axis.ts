const tick = { fill: "var(--ink-2)", fontSize: 13 };

export const X_AXIS = {
  dataKey: "label",
  tick,
  tickLine: false,
  axisLine: { stroke: "var(--line)" },
} as const;

export const Y_AXIS = {
  tick,
  tickLine: false,
  axisLine: false,
  width: 64,
} as const;

/** A size for the first render, before the container has been measured. */
export const INITIAL_SIZE = { width: 480, height: 280 };
