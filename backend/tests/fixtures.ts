import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import type { Transaction } from "../../src/types/finance";

export const txn = (values: Partial<Transaction> = {}): Transaction => ({
  id: "t1",
  type: "Expense",
  amount: 500,
  category: "food",
  title: "Lunch",
  note: "",
  paymentMethod: "card",
  date: "2026-12-01",
  createdAt: "2026-12-01T09:00:00.000Z",
  ...values,
});

/** Starts a server on any free port and returns its address. */
export const listen = async (server: Server): Promise<string> => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};
