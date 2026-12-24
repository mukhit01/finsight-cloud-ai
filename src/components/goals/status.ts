import type { GoalStatus } from "../../utils/finance";

/** Badge colors, in display order. Names are in src/locales, under "goals". */
export const GOAL_STATUS = {
  "in-progress": "brand",
  "not-started": "neutral",
  completed: "positive",
} as const satisfies Record<GoalStatus, string>;
