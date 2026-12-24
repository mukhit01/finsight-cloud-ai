import type { Server } from "node:http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDemoData } from "../../src/data/demoData";
import { apiFinanceService as service } from "../../src/services/apiFinanceService";
import type { Transaction } from "../../src/types/finance";
import { DEMO_USER_ID } from "../src/config";
import { createTransactionsHandler } from "../src/handlers";
import { createLocalServer } from "../src/local/server";
import { createMemoryRepository } from "../src/repositories/memory";
import type { TransactionRepository } from "../src/repository";
import { listen, txn } from "./fixtures";

let repository: TransactionRepository;
let server: Server;
let base: string;

beforeEach(async () => {
  repository = createMemoryRepository();
  server = createLocalServer(repository, () =>
    Promise.reject(new Error("not used here")),
  );
  base = await listen(server);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  server.closeAllConnections();
  server.close();
});

const call = async (method: string, path: string, body?: unknown) => {
  const response = await fetch(`${base}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: (text ? JSON.parse(text) : undefined) as any,
  };
};
const list = async (): Promise<Transaction[]> =>
  (await call("GET", "/transactions")).body.transactions;

describe("GET /transactions", () => {
  it("returns an empty list, then the newest first", async () => {
    expect(await list()).toEqual([]);
    await call("POST", "/transactions", txn({ id: "old", date: "2026-10-01" }));
    await call("POST", "/transactions", txn({ id: "new" }));
    expect((await list()).map((t) => t.id)).toEqual(["new", "old"]);
  });

  it("is never cached and doesn't reveal the user ID", async () => {
    await call("POST", "/transactions", txn());
    const reply = await call("GET", "/transactions");
    expect(reply.headers.get("cache-control")).toBe("no-store");
    expect(JSON.stringify(reply.body)).not.toContain(DEMO_USER_ID);
  });
});

describe("POST /transactions", () => {
  it("creates, then updates with the same ID", async () => {
    const created = await call("POST", "/transactions", txn());
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ transaction: txn() });

    const edited = txn({ amount: 750.5, date: "2026-11-02", note: "Changed" });
    expect((await call("POST", "/transactions", edited)).status).toBe(200);
    expect(await list()).toEqual([edited]);
  });

  it("sets the ID and time of a new transaction sent without them", async () => {
    const rest: Partial<Transaction> = txn();
    delete rest.id;
    delete rest.createdAt;
    const { status, body } = await call("POST", "/transactions", rest);
    expect(status).toBe(201);
    expect(body.transaction).toMatchObject(rest);
    expect(body.transaction.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(await list()).toEqual([body.transaction]);
  });

  it("stores only known fields, under the fixed user", async () => {
    await call("POST", "/transactions", {
      ...txn({ title: "  Lunch  " }),
      userId: "someone-else",
      isAdmin: true,
    });
    expect(await repository.list("someone-else")).toEqual([]);
    expect(await repository.list(DEMO_USER_ID)).toEqual([txn()]);
  });

  it("accepts every demo record unchanged", async () => {
    const { transactions } = buildDemoData("2026-12-23");
    for (const t of transactions) {
      const { status, body } = await call("POST", "/transactions", t);
      expect([t.id, status]).toEqual([t.id, 201]);
      expect(body.transaction).toEqual(t);
    }
    expect(await list()).toHaveLength(transactions.length);
  });

  it.each<[string, unknown]>([
    ["amount", 0],
    ["amount", -5],
    ["amount", "500"],
    ["amount", null],
    ["amount", 1.005],
    ["amount", 1e15],
    ["type", "Transfer"],
    ["type", "constructor"],
    ["category", "salary"],
    ["category", ["food"]],
    ["paymentMethod", "Balance"],
    ["date", "2026-02-30"],
    ["date", "01.12.2026"],
    ["date", undefined],
    ["title", "   "],
    ["title", "x".repeat(201)],
    ["note", 5],
    ["note", "x".repeat(1001)],
    ["id", ""],
    ["id", "a/b"],
    ["id", null],
    ["createdAt", "yesterday"],
    ["createdAt", undefined],
    ["titleKey", "a.b"],
    ["goalId", "g1"],
  ])("rejects %s = %j", async (field, value) => {
    const { status, body } = await call("POST", "/transactions", {
      ...txn(),
      [field]: value,
    });
    expect(status).toBe(400);
    expect(Object.keys(body.error.fields)).toEqual([field]);
    expect(await list()).toEqual([]);
  });

  it("requires a goal for a goal contribution", async () => {
    const { status, body } = await call(
      "POST",
      "/transactions",
      txn({
        type: "Goal",
        category: "Goal Contribution",
        paymentMethod: "Balance",
      }),
    );
    expect(status).toBe(400);
    expect(Object.keys(body.error.fields)).toEqual(["goalId"]);
  });

  it("rejects bodies that aren't a JSON object", async () => {
    for (const body of ["{oops", "", "null", "[]", '"text"']) {
      expect((await call("POST", "/transactions", body)).status).toBe(400);
    }
    const large = txn({ note: "x".repeat(20_000) });
    expect((await call("POST", "/transactions", large)).status).toBe(413);
    // Other sites can send plain text without the browser asking first.
    const form = await fetch(`${base}/api/transactions`, {
      method: "POST",
      body: JSON.stringify(txn()),
    });
    expect(form.status).toBe(415);
    expect(await list()).toEqual([]);
  });
});

describe("DELETE /transactions/{id}", () => {
  it("deletes once, then reports it missing", async () => {
    await call("POST", "/transactions", txn());
    const deleted = await call("DELETE", "/transactions/t1");
    expect([deleted.status, deleted.body]).toEqual([204, undefined]);
    expect(await list()).toEqual([]);

    const again = await call("DELETE", "/transactions/t1");
    expect(again.status).toBe(404);
    expect(again.body.error.code).toBe("transaction_not_found");
  });

  it("rejects an invalid ID", async () => {
    expect((await call("DELETE", "/transactions/a%20b")).status).toBe(400);
  });
});

describe("GET /summary", () => {
  it("follows every create, edit and delete", async () => {
    const summary = async () =>
      (await call("GET", "/summary?month=2026-12")).body;
    await call(
      "POST",
      "/transactions",
      txn({ id: "pay", type: "Income", category: "salary", amount: 2000 }),
    );
    await call("POST", "/transactions", txn());
    expect((await summary()).totals).toMatchObject({
      income: 2000,
      expenses: 500,
      balance: 1500,
      savingsRate: 75,
    });
    await call("POST", "/transactions", txn({ amount: 1000 }));
    expect((await summary()).totals).toMatchObject({
      expenses: 1000,
      savingsRate: 50,
    });
    await call("DELETE", "/transactions/t1");
    expect((await summary()).totals).toMatchObject({
      expenses: 0,
      balance: 2000,
      savingsRate: 100,
    });
  });

  it("uses the current month by default and rejects a bad one", async () => {
    const { status, body } = await call("GET", "/summary");
    expect(status).toBe(200);
    expect(body.month).toMatch(/^\d{4}-\d{2}$/);
    for (const month of ["2026-13", "december", ""]) {
      const reply = await call("GET", `/summary?month=${month}`);
      expect([reply.status, reply.body.error?.code]).toEqual([
        400,
        "invalid_month",
      ]);
    }
  });
});

describe("failures", () => {
  it("answers 404 for unknown routes and methods", async () => {
    expect((await call("GET", "/nothing")).status).toBe(404);
    expect((await call("PUT", "/transactions", txn())).status).toBe(404);
    expect((await fetch(`${base}/transactions`)).status).toBe(404);
  });

  it("hides the details of a storage failure and logs them", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const handler = createTransactionsHandler({
      ...repository,
      list: () => Promise.reject(new Error("secret table name")),
    });
    const reply = await handler({ routeKey: "GET /transactions" });
    expect(reply.statusCode).toBe(500);
    expect(reply.body).not.toContain("secret");
    expect(log).toHaveBeenCalledOnce();
  });

  it("reads a body that API Gateway sent as base64", async () => {
    const reply = await createTransactionsHandler(repository)({
      routeKey: "POST /transactions",
      headers: { "content-type": "application/json" },
      body: Buffer.from(JSON.stringify(txn({ title: "Кофе" }))).toString(
        "base64",
      ),
      isBase64Encoded: true,
    });
    expect(reply.statusCode).toBe(201);
    expect((await list())[0].title).toBe("Кофе");
  });
});

describe("the interface's own API client", () => {
  beforeEach(() => {
    const send = fetch;
    vi.stubGlobal("fetch", (path: string, options: RequestInit) =>
      send(base + path, options),
    );
  });

  it("creates, edits and deletes through the backend", async () => {
    await service.saveTransaction(txn({ titleKey: undefined }));
    expect(await service.listTransactions()).toEqual([txn()]);
    await service.saveTransaction(txn({ title: "Түскі ас" }));
    expect((await service.listTransactions())[0].title).toBe("Түскі ас");
    await service.deleteTransaction("t1");
    expect(await service.listTransactions()).toEqual([]);
  });

  it("treats a transaction that is already gone as deleted", async () => {
    await expect(service.deleteTransaction("t1")).resolves.toBeUndefined();
  });

  it("turns failures into errors the interface can translate", async () => {
    await expect(
      service.saveTransaction(txn({ amount: -1 })),
    ).rejects.toMatchObject({ key: "rejected" });
    server.closeAllConnections();
    server.close();
    await expect(service.listTransactions()).rejects.toMatchObject({
      key: "network",
    });
  });
});
