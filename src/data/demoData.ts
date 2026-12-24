import { GOAL_CATEGORY, GOAL_PAYMENT_METHOD } from "../config/categories";
import en from "../locales/en.json";
import type {
  Budget,
  DateKey,
  Goal,
  MonthKey,
  Transaction,
  TransactionType,
} from "../types/finance";
import { addMonths, lastMonths, monthOf } from "../utils/date";
import { sumMoney } from "../utils/money";

/*
 * Invented sample records for demonstrations. Nothing here is loaded unless
 * the person asks for it, and every ID starts with DEMO_PREFIX so the records
 * can be removed again without touching real ones.
 */
export const DEMO_PREFIX = "demo-";

export const isDemo = (record: { id: string }) =>
  record.id.startsWith(DEMO_PREFIX);

type TitleKey = keyof (typeof en)["demo"];

/**
 * Sample records saved before the app was translated have only an English
 * title. This finds its key, so they follow the interface language too.
 */
export const withTitleKey = <
  T extends { id: string; goalId?: string; title: string; titleKey?: string },
>(
  record: T,
): T => {
  if (record.titleKey) return record;
  if (!isDemo({ id: record.goalId ?? record.id })) return record;
  const match = Object.entries(en.demo).find(
    ([, title]) => title === record.title,
  );
  return match ? { ...record, titleKey: match[0] } : record;
};

/** day, type, category, title key, payment method, amount for each of 6 months */
type Row = [number, TransactionType, string, TitleKey, string, number[]];

const ROWS: Row[] = [
  [
    1,
    "Income",
    "salary",
    "salary",
    "bank",
    [620000, 620000, 620000, 650000, 650000, 650000],
  ],
  [
    2,
    "Expense",
    "rent",
    "rent",
    "bank",
    [180000, 180000, 180000, 180000, 180000, 180000],
  ],
  [
    3,
    "Expense",
    "food",
    "groceries",
    "card",
    [31400, 28900, 33700, 30250, 35600, 32800],
  ],
  [
    5,
    "Expense",
    "utilities",
    "utilities",
    "mobile",
    [14200, 15800, 18900, 24300, 28700, 31500],
  ],
  [
    7,
    "Expense",
    "transport",
    "busPass",
    "mobile",
    [9500, 9500, 9500, 9500, 9500, 9500],
  ],
  [
    9,
    "Expense",
    "entertainment",
    "cinema",
    "card",
    [6800, 0, 7200, 9400, 0, 8600],
  ],
  [
    11,
    "Expense",
    "food",
    "groceries",
    "card",
    [27600, 34100, 29800, 31900, 30400, 36200],
  ],
  [
    12,
    "Income",
    "freelance",
    "project",
    "bank",
    [0, 95000, 0, 120000, 0, 140000],
  ],
  [
    14,
    "Expense",
    "health",
    "pharmacy",
    "cash",
    [5400, 12800, 0, 7600, 19500, 6300],
  ],
  [
    16,
    "Expense",
    "shopping",
    "clothes",
    "card",
    [42000, 18500, 0, 56000, 24900, 47500],
  ],
  [
    18,
    "Expense",
    "food",
    "dinner",
    "card",
    [14800, 11200, 16900, 13500, 21400, 18700],
  ],
  [
    19,
    "Expense",
    "transport",
    "taxi",
    "mobile",
    [7800, 10400, 6900, 11600, 12900, 14300],
  ],
  [
    21,
    "Expense",
    "food",
    "groceries",
    "card",
    [29300, 30800, 32200, 28700, 33900, 41600],
  ],
  [
    22,
    "Expense",
    "shopping",
    "gifts",
    "mobile",
    [0, 0, 12500, 0, 16800, 39000],
  ],
  [
    24,
    "Income",
    "cashback",
    "cashback",
    "card",
    [4200, 3900, 4600, 5100, 4800, 6200],
  ],
  [
    27,
    "Expense",
    "entertainment",
    "subscriptions",
    "card",
    [4990, 4990, 4990, 4990, 4990, 4990],
  ],
];

const LIMITS: [string, number][] = [
  ["rent", 180000],
  ["food", 125000],
  ["shopping", 70000],
  ["transport", 30000],
  ["utilities", 35000],
  ["entertainment", 20000],
];

const GOALS: {
  key: string;
  titleKey: TitleKey;
  target: number;
  day: number;
  amounts: number[];
  /** Months until the deadline. */
  due?: number;
}[] = [
  {
    key: "emergency",
    titleKey: "goalEmergency",
    target: 900000,
    day: 4,
    amounts: [60000, 60000, 60000, 70000, 70000, 70000],
    due: 6,
  },
  {
    key: "laptop",
    titleKey: "goalLaptop",
    target: 420000,
    day: 6,
    amounts: [0, 40000, 40000, 40000, 50000, 50000],
    due: 4,
  },
  {
    key: "course",
    titleKey: "goalCourse",
    target: 90000,
    day: 8,
    amounts: [30000, 30000, 30000, 0, 0, 0],
  },
  {
    key: "trip",
    titleKey: "goalTrip",
    target: 250000,
    day: 10,
    amounts: [0, 0, 0, 0, 0, 0],
    due: 8,
  },
];

const dayOf = (month: MonthKey, day: number): DateKey =>
  `${month}-${String(day).padStart(2, "0")}`;

/** Six months of records ending today. Nothing is dated in the future. */
export const buildDemoData = (today: DateKey) => {
  const thisMonth = monthOf(today);
  const months = lastMonths(thisMonth, 6);
  const stamp = (date: DateKey) => `${date}T09:00:00.000Z`;

  const transactions: Transaction[] = months.flatMap((month, i) => {
    const regular = ROWS.map(
      ([
        day,
        type,
        category,
        titleKey,
        paymentMethod,
        amounts,
      ]): Transaction => {
        const date = dayOf(month, day);
        return {
          id: `${DEMO_PREFIX}${date}-${category}`,
          type,
          category,
          title: en.demo[titleKey],
          titleKey,
          paymentMethod,
          amount: amounts[i],
          note: "",
          date,
          createdAt: stamp(date),
        };
      },
    );
    const contributions = GOALS.map((goal): Transaction => {
      const date = dayOf(month, goal.day);
      return {
        id: `${DEMO_PREFIX}${date}-${goal.key}`,
        type: "Goal",
        category: GOAL_CATEGORY,
        title: en.demo[goal.titleKey],
        titleKey: goal.titleKey,
        paymentMethod: GOAL_PAYMENT_METHOD,
        amount: goal.amounts[i],
        note: "",
        date,
        createdAt: stamp(date),
        goalId: `${DEMO_PREFIX}goal-${goal.key}`,
      };
    });
    return [...regular, ...contributions].filter(
      (t) => t.amount > 0 && t.date <= today,
    );
  });

  const goals: Goal[] = GOALS.map((goal) => {
    const id = `${DEMO_PREFIX}goal-${goal.key}`;
    return {
      id,
      title: en.demo[goal.titleKey],
      titleKey: goal.titleKey,
      targetAmount: goal.target,
      savedAmount: sumMoney(
        transactions.filter((t) => t.goalId === id).map((t) => t.amount),
      ),
      deadline: goal.due ? dayOf(addMonths(thisMonth, goal.due), 1) : undefined,
      createdAt: stamp(dayOf(months[0], 1)),
    };
  });

  const budgets: Budget[] = months.slice(-2).flatMap((month) =>
    LIMITS.map(([category, limit]) => ({
      id: `${DEMO_PREFIX}budget-${month}-${category}`,
      category,
      limit,
      month,
      createdAt: stamp(dayOf(month, 1)),
    })),
  );

  return { transactions, budgets, goals };
};
