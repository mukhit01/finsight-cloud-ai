import { beforeEach, describe, expect, it, vi } from "vitest";
import { isDemo } from "../src/data/demoData";
import * as actions from "../src/services/financeActions";
import { localFinanceService as service } from "../src/services/localFinanceService";
import type { Goal, Transaction } from "../src/types/finance";
import { toDateKey } from "../src/utils/date";
import { titleFields } from "../src/utils/titleFields";
import { totalBalance } from "../src/utils/finance";

/** Like the browser's: keys are enumerable, methods aren't. */
const fakeStorage = () => {
  const define = (value: unknown) => ({ value, enumerable: false });
  const store: Record<string, string> = Object.create(null, {
    getItem: define((key: string) => store[key] ?? null),
    setItem: define((key: string, value: string) => {
      store[key] = value;
    }),
  });
  return store;
};

let storage: Record<string, string>;
beforeEach(() => {
  storage = fakeStorage();
  vi.stubGlobal("localStorage", storage);
});

const txn = (values: Partial<Transaction> = {}): Transaction => ({
  id: "t1",
  type: "Expense",
  amount: 500,
  category: "food",
  title: "Lunch",
  note: "",
  paymentMethod: "card",
  date: "2026-12-01",
  createdAt: "2026-12-01T00:00:00.000Z",
  ...values,
});

const goal: Goal = {
  id: "g1",
  title: "Laptop",
  targetAmount: 1000,
  savedAmount: 0,
  createdAt: "",
};

const loadAll = async () => ({
  transactions: await service.listTransactions(),
  budgets: await service.listBudgets(),
  goals: await service.listGoals(),
});

describe("transactions", () => {
  it("files a transaction under its own month", async () => {
    await service.saveTransaction(txn());
    expect(Object.keys(storage)).toEqual(["Transactions_2026-12"]);
  });

  it("keeps an edit that moves to another month, without a duplicate", async () => {
    await service.saveTransaction(txn());
    await service.saveTransaction(txn({ date: "2026-11-15", amount: 700 }));
    expect(await service.listTransactions()).toEqual([
      txn({ date: "2026-11-15", amount: 700 }),
    ]);
  });

  it("deletes only the chosen transaction", async () => {
    await service.saveTransaction(txn());
    await service.saveTransaction(txn({ id: "t2" }));
    await service.deleteTransaction("t1");
    expect((await service.listTransactions()).map((t) => t.id)).toEqual(["t2"]);
  });

  it("doesn't overwrite damaged data", async () => {
    storage["Transactions_2026-12"] = "{oops";
    await expect(service.listTransactions()).rejects.toThrow("damaged");
    await expect(service.saveTransaction(txn())).rejects.toThrow("damaged");
    expect(storage["Transactions_2026-12"]).toBe("{oops");
  });
});

describe("records from the earlier version", () => {
  it("reads old payment methods, deadlines and budgets", async () => {
    const localMidnight = new Date(2027, 4, 1);
    storage["Transactions_2026-12"] = JSON.stringify([
      txn({ paymentMethod: "upi" }),
    ]);
    storage.goals = JSON.stringify([
      { ...goal, status: "not-started", deadline: localMidnight },
    ]);
    storage.budgets = JSON.stringify({
      "2026-12": [
        {
          id: "b1",
          category: "food",
          limit: 9,
          spent: 4,
          status: 44,
          month: "2026-12",
          createdAt: "",
        },
      ],
    });
    const data = await loadAll();
    expect(data.transactions[0].paymentMethod).toBe("mobile");
    expect(data.goals[0].deadline).toBe("2027-05-01");
    expect(data.budgets).toEqual([
      { id: "b1", category: "food", limit: 9, month: "2026-12", createdAt: "" },
    ]);
  });
});

describe("sample records", () => {
  it("gives older sample records a translatable title, but not real ones", async () => {
    storage["Transactions_2026-12"] = JSON.stringify([
      txn({ id: "demo-2026-12-05-taxi", title: "Taxi rides" }),
      txn({ id: "demo-2026-12-06-taxi", title: "My own title" }),
      txn({ id: "mine", title: "Taxi rides" }),
    ]);
    const keys = (await service.listTransactions()).map((t) => t.titleKey);
    expect(keys).toEqual(["taxi", undefined, undefined]);
  });

  it("keeps the translated title until someone changes it", () => {
    const record = { title: "Gifts", titleKey: "gifts" };
    const titleOf = () => "Подарки";
    expect(titleFields(record, titleOf, "Подарки ")).toEqual(record);
    expect(titleFields(record, titleOf, "Цветы")).toEqual({
      title: "Цветы",
      titleKey: undefined,
    });
    expect(titleFields(undefined, titleOf, " Хлеб ")).toEqual({
      title: "Хлеб",
      titleKey: undefined,
    });
  });
});

describe("goals and balance", () => {
  it("returns the money when a contribution is deleted", async () => {
    await service.saveGoal(goal);
    await actions.contributeToGoal(service, goal, 400);
    let data = await loadAll();
    expect(data.goals[0].savedAmount).toBe(400);
    expect(totalBalance(data.transactions)).toBe(-400);

    await actions.removeTransaction(service, data.transactions[0], data.goals);
    data = await loadAll();
    expect(data.goals[0].savedAmount).toBe(0);
    expect(data.transactions).toEqual([]);
  });

  it("undoes the transaction when the goal can't be saved", async () => {
    const failing = {
      ...service,
      saveGoal: () => Promise.reject(new Error("full")),
    };
    await expect(actions.contributeToGoal(failing, goal, 400)).rejects.toThrow(
      "full",
    );
    expect(await service.listTransactions()).toEqual([]);
  });

  it("deletes a goal together with its contributions", async () => {
    await service.saveTransaction(txn());
    await service.saveGoal(goal);
    await actions.contributeToGoal(service, goal, 400);
    const data = await loadAll();
    await actions.removeGoal(service, data.goals[0], data.transactions);
    const after = await loadAll();
    expect(after.goals).toEqual([]);
    expect(after.transactions.map((t) => t.id)).toEqual(["t1"]);
  });
});

describe("budgets", () => {
  it("copies last month without replacing existing limits", async () => {
    const base = { createdAt: "", month: "2026-11" };
    await service.saveBudget({ ...base, id: "a", category: "food", limit: 10 });
    await service.saveBudget({ ...base, id: "b", category: "rent", limit: 20 });
    await service.saveBudget({
      ...base,
      id: "c",
      category: "food",
      limit: 99,
      month: "2026-12",
    });
    await actions.copyBudgets(
      service,
      await service.listBudgets(),
      "2026-11",
      "2026-12",
    );
    const december = (await service.listBudgets()).filter(
      (b) => b.month === "2026-12",
    );
    expect(december.map((b) => [b.category, b.limit])).toEqual([
      ["food", 99],
      ["rent", 20],
    ]);
  });
});

describe("demo data", () => {
  it("adds consistent records that can all be removed", async () => {
    await service.saveTransaction(txn({ id: "mine" }));
    await actions.addDemoData(service, []);
    const data = await loadAll();
    const today = toDateKey(new Date());

    expect(data.transactions.length).toBeGreaterThan(60);
    expect(new Set(data.transactions.map((t) => t.id)).size).toBe(
      data.transactions.length,
    );
    expect(data.transactions.filter(isDemo).every((t) => t.date <= today)).toBe(
      true,
    );
    for (const g of data.goals) {
      const paid = data.transactions.filter((t) => t.goalId === g.id);
      expect(paid.reduce((sum, t) => sum + t.amount, 0)).toBe(g.savedAmount);
    }

    await actions.dropDemoData(service, data);
    const after = await loadAll();
    expect(after.transactions.map((t) => t.id)).toEqual(["mine"]);
    expect(after.budgets).toEqual([]);
    expect(after.goals).toEqual([]);
  });
});
