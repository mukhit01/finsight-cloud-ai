import {
  DeleteCommand,
  PutCommand,
  QueryCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import type { Transaction } from "../../../src/types/finance";
import type { TransactionRepository } from "../repository";

/** A transaction as stored: `id` becomes the sort key. */
type Item = Omit<Transaction, "id"> & { userId: string; transactionId: string };

const toItem = (userId: string, { id, ...rest }: Transaction): Item => ({
  userId,
  transactionId: id,
  ...rest,
});

const fromItem = (item: Item): Transaction => {
  const { transactionId, ...rest } = item;
  const transaction: Transaction & { userId?: string } = {
    id: transactionId,
    ...rest,
  };
  delete transaction.userId;
  return transaction;
};

/** Keeps transactions in a table keyed by userId and transactionId. */
export const createDynamoRepository = (
  client: DynamoDBDocumentClient,
  tableName: string,
): TransactionRepository => ({
  async list(userId) {
    const transactions: Transaction[] = [];
    let start: Record<string, unknown> | undefined;
    // A query returns at most 1 MB at a time.
    do {
      const page = await client.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: "userId = :userId",
          ExpressionAttributeValues: { ":userId": userId },
          // The app reloads right after saving and must see that change.
          ConsistentRead: true,
          ExclusiveStartKey: start,
        }),
      );
      transactions.push(...((page.Items ?? []) as Item[]).map(fromItem));
      start = page.LastEvaluatedKey;
    } while (start);
    return transactions;
  },

  async save(userId, transaction) {
    const { Attributes } = await client.send(
      new PutCommand({
        TableName: tableName,
        Item: toItem(userId, transaction),
        ReturnValues: "ALL_OLD",
      }),
    );
    return Attributes ? "updated" : "created";
  },

  async remove(userId, id) {
    const { Attributes } = await client.send(
      new DeleteCommand({
        TableName: tableName,
        Key: { userId, transactionId: id },
        ReturnValues: "ALL_OLD",
      }),
    );
    return Attributes !== undefined;
  },
});
