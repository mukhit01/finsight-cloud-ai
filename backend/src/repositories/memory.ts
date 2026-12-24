import type { Transaction } from "../../../src/types/finance";
import type { TransactionRepository } from "../repository";

/** Keeps transactions until the process ends. For tests. */
export const createMemoryRepository = (): TransactionRepository => {
  const users = new Map<string, Map<string, Transaction>>();
  const of = (userId: string) => {
    const items = users.get(userId) ?? new Map<string, Transaction>();
    users.set(userId, items);
    return items;
  };

  return {
    async list(userId) {
      return structuredClone([...of(userId).values()]);
    },
    async save(userId, transaction) {
      const result = of(userId).has(transaction.id) ? "updated" : "created";
      of(userId).set(transaction.id, structuredClone(transaction));
      return result;
    },
    async remove(userId, id) {
      return of(userId).delete(id);
    },
  };
};
