import type { Transaction } from "../types/finance";

export interface TransactionFilters {
  search: string;
  /** An empty string means "any" for each of these. */
  type: string;
  category: string;
  method: string;
}

export const NO_FILTERS: TransactionFilters = {
  search: "",
  type: "",
  category: "",
  method: "",
};

/** Every word typed must appear in the text shown for a transaction. */
export const filterTransactions = (
  transactions: Transaction[],
  { search, type, category, method }: TransactionFilters,
  textOf: (transaction: Transaction) => string,
) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return transactions.filter((t) => {
    if (type && t.type !== type) return false;
    if (category && t.category !== category) return false;
    if (method && t.paymentMethod !== method) return false;
    const text = textOf(t).toLowerCase();
    return words.every((word) => text.includes(word));
  });
};
