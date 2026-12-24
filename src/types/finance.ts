export type TransactionType = "Income" | "Expense" | "Goal";

/** A calendar day, "YYYY-MM-DD", with no time or time zone. */
export type DateKey = string;
/** A calendar month, "YYYY-MM". */
export type MonthKey = string;

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Always positive. `type` decides the direction. */
  amount: number;
  category: string;
  title: string;
  /** Set on sample records, whose title is translated. */
  titleKey?: string;
  note: string;
  paymentMethod: string;
  date: DateKey;
  createdAt: string;
  /** Set on goal contributions so removing one can update its goal. */
  goalId?: string;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  month: MonthKey;
  createdAt: string;
}

export interface Goal {
  id: string;
  title: string;
  /** Set on sample records, whose title is translated. */
  titleKey?: string;
  targetAmount: number;
  savedAmount: number;
  deadline?: DateKey;
  createdAt: string;
}
