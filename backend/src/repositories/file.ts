import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Transaction } from "../../../src/types/finance";
import type { TransactionRepository } from "../repository";

type Stored = Record<string, Record<string, Transaction>>;

/** Keeps transactions in one JSON file. For local development only. */
export const createFileRepository = (path: string): TransactionRepository => {
  const read = async (): Promise<Stored> => {
    let text: string;
    try {
      text = await readFile(path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw error;
    }
    // A damaged file throws here, so it is never overwritten.
    return JSON.parse(text) as Stored;
  };

  const write = async (data: Stored) => {
    await mkdir(dirname(path), { recursive: true });
    // Replace the file in one step, so a crash can't leave half of it.
    await writeFile(`${path}.tmp`, JSON.stringify(data, null, 2));
    await rename(`${path}.tmp`, path);
  };

  // One at a time, so two requests can't overwrite each other's change.
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(task: () => Promise<T>): Promise<T> => {
    const next = last.then(task, task);
    last = next;
    return next;
  };

  return {
    list: (userId) =>
      inTurn(async () => Object.values((await read())[userId] ?? {})),

    save: (userId, transaction) =>
      inTurn(async () => {
        const data = await read();
        const items = (data[userId] ??= {});
        const result = Object.hasOwn(items, transaction.id)
          ? "updated"
          : "created";
        items[transaction.id] = transaction;
        await write(data);
        return result;
      }),

    remove: (userId, id) =>
      inTurn(async () => {
        const data = await read();
        if (!data[userId] || !Object.hasOwn(data[userId], id)) return false;
        delete data[userId][id];
        await write(data);
        return true;
      }),
  };
};
