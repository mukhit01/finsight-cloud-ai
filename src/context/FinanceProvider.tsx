import { useLocale } from "../i18n/useLocale";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import LoadError from "../components/ui/LoadError";
import { isDemo } from "../data/demoData";
import { financeService as service } from "../services";
import * as actions from "../services/financeActions";
import type { Budget, Goal, Transaction } from "../types/finance";
import { FinanceContext, type FinanceStore } from "./financeContext";

interface Data {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}

const fetchAll = async (): Promise<Data> => {
  const [transactions, budgets, goals] = await Promise.all([
    service.listTransactions(),
    service.listBudgets(),
    service.listGoals(),
  ]);
  return { transactions, budgets, goals };
};

/** Loads all records once and shares them, so every page shows the same data. */
const FinanceProvider = ({ children }: { children: ReactNode }) => {
  const { t, errorText } = useLocale();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<unknown>(null);

  const reload = useCallback(async () => setData(await fetchAll()), []);

  const load = useCallback(() => {
    fetchAll().then((loaded) => {
      setData(loaded);
      setError(null);
    }, setError);
  }, []);

  useEffect(load, [load]);

  const store = useMemo<FinanceStore | null>(() => {
    if (!data) return null;

    // Reload even after a failure: part of a multi-step change may have saved.
    const run = async (change: Promise<void>) => {
      try {
        await change;
      } finally {
        await reload();
      }
    };

    return {
      ...data,
      hasDemoData:
        data.transactions.some(isDemo) ||
        data.budgets.some(isDemo) ||
        data.goals.some(isDemo),
      saveTransaction: (t) => run(service.saveTransaction(t)),
      deleteTransaction: (t) =>
        run(actions.removeTransaction(service, t, data.goals)),
      saveBudget: (b) => run(service.saveBudget(b)),
      deleteBudget: (id) => run(service.deleteBudget(id)),
      copyBudgets: (from, to) =>
        run(actions.copyBudgets(service, data.budgets, from, to)),
      saveGoal: (goal) => run(service.saveGoal(goal)),
      deleteGoal: (goal) =>
        run(actions.removeGoal(service, goal, data.transactions)),
      contribute: (goal, amount) =>
        run(actions.contributeToGoal(service, goal, amount)),
      loadDemoData: () => run(actions.addDemoData(service, data.budgets)),
      removeDemoData: () => run(actions.dropDemoData(service, data)),
    };
  }, [data, reload]);

  if (error) return <LoadError message={errorText(error)} onRetry={load} />;
  if (!store) {
    return (
      <p role="status" className="text-ink-2 p-8">
        {t("app.loading")}
      </p>
    );
  }
  return (
    <FinanceContext.Provider value={store}>{children}</FinanceContext.Provider>
  );
};

export default FinanceProvider;
