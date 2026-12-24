import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CreateTableCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import dynalite from "dynalite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDynamoRepository } from "../src/repositories/dynamo";
import { createFileRepository } from "../src/repositories/file";
import { createMemoryRepository } from "../src/repositories/memory";
import type { TransactionRepository } from "../src/repository";
import { listen, txn } from "./fixtures";

/* An emulator in this process. Nothing here can reach AWS. */
const emulator = dynalite({ createTableMs: 0 });
let client: DynamoDBDocumentClient;
let folder: string;
let count = 0;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "finsight-"));
  client = DynamoDBDocumentClient.from(
    new DynamoDBClient({
      endpoint: await listen(emulator),
      region: "us-east-1",
      credentials: { accessKeyId: "test", secretAccessKey: "test" },
    }),
  );
});

afterAll(async () => {
  client.destroy();
  emulator.close();
  await rm(folder, { recursive: true });
});

const newFile = () => join(folder, `${++count}`, "transactions.json");

const newTable = async () => {
  const TableName = `transactions-${++count}`;
  await client.send(
    new CreateTableCommand({
      TableName,
      BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: [
        { AttributeName: "userId", AttributeType: "S" },
        { AttributeName: "transactionId", AttributeType: "S" },
      ],
      KeySchema: [
        { AttributeName: "userId", KeyType: "HASH" },
        { AttributeName: "transactionId", KeyType: "RANGE" },
      ],
    }),
  );
  return TableName;
};

describe.each<[string, () => Promise<TransactionRepository>]>([
  ["memory", async () => createMemoryRepository()],
  ["file", async () => createFileRepository(newFile())],
  ["DynamoDB", async () => createDynamoRepository(client, await newTable())],
])("%s repository", (_name, create) => {
  let repository: TransactionRepository;
  beforeEach(async () => {
    repository = await create();
  });

  it("starts empty", async () => {
    expect(await repository.list("u")).toEqual([]);
  });

  it("returns exactly what was saved", async () => {
    const full = txn({
      type: "Goal",
      amount: 1234.56,
      title: "Қаржылық қор / Подушка ₸",
      titleKey: "goalEmergency",
      goalId: "g1",
    });
    expect(await repository.save("u", full)).toBe("created");
    expect(await repository.list("u")).toEqual([full]);
  });

  it("replaces a transaction with the same ID, dropping old fields", async () => {
    await repository.save("u", txn({ titleKey: "taxi" }));
    const edited = txn({ amount: 700, date: "2026-11-15" });
    expect(await repository.save("u", edited)).toBe("updated");
    expect(await repository.list("u")).toEqual([edited]);
  });

  it("removes one transaction and reports a missing one", async () => {
    await repository.save("u", txn());
    await repository.save("u", txn({ id: "t2" }));
    expect(await repository.remove("u", "t1")).toBe(true);
    expect(await repository.remove("u", "t1")).toBe(false);
    expect((await repository.list("u")).map((t) => t.id)).toEqual(["t2"]);
  });

  it("keeps users apart", async () => {
    await repository.save("a", txn());
    expect(await repository.list("b")).toEqual([]);
    expect(await repository.remove("b", "t1")).toBe(false);
    expect(await repository.list("a")).toHaveLength(1);
  });

  it("keeps every record when many are saved at once", async () => {
    const ids = Array.from({ length: 30 }, (_, i) => `t${i}`);
    await Promise.all(ids.map((id) => repository.save("u", txn({ id }))));
    const saved = (await repository.list("u")).map((t) => t.id);
    expect(saved.sort()).toEqual(ids.sort());
  });
});

describe("file repository", () => {
  it("still has the data after a restart", async () => {
    const path = newFile();
    await createFileRepository(path).save("u", txn());
    expect(await createFileRepository(path).list("u")).toEqual([txn()]);
  });

  it("never overwrites a damaged file", async () => {
    const path = newFile();
    const repository = createFileRepository(path);
    await repository.save("u", txn());
    await writeFile(path, "{oops");
    await expect(repository.list("u")).rejects.toThrow();
    await expect(repository.save("u", txn())).rejects.toThrow();
    expect(await readFile(path, "utf8")).toBe("{oops");
  });
});

describe("DynamoDB repository", () => {
  it("uses userId and transactionId as the keys", async () => {
    const TableName = await newTable();
    await createDynamoRepository(client, TableName).save("u", txn());
    const { Item } = await client.send(
      new GetCommand({ TableName, Key: { userId: "u", transactionId: "t1" } }),
    );
    expect(Item).toMatchObject({ userId: "u", transactionId: "t1" });
    expect(Item).not.toHaveProperty("id");
  });

  it("reads past the 1 MB limit of a single query", async () => {
    const repository = createDynamoRepository(client, await newTable());
    const note = "x".repeat(100_000);
    for (let i = 0; i < 15; i++) {
      await repository.save("u", txn({ id: `t${i}`, note }));
    }
    expect(await repository.list("u")).toHaveLength(15);
  });
});
