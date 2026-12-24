import type { Transaction } from "../../src/types/finance";

/**
 * Where transactions are kept. The handlers depend only on this, so the local
 * and the DynamoDB versions can be swapped without touching them.
 */
export interface TransactionRepository {
  /** Every transaction of one user, in no particular order. */
  list(userId: string): Promise<Transaction[]>;
  /** Creates the transaction, or replaces the one with the same ID. */
  save(
    userId: string,
    transaction: Transaction,
  ): Promise<"created" | "updated">;
  /** False when there was no such transaction. */
  remove(userId: string, id: string): Promise<boolean>;
}
