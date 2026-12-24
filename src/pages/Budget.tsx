import { useLocale } from "../i18n/useLocale";
import { Plus } from "lucide-react";
import { useState } from "react";
import BudgetForm from "../components/budgets/BudgetForm";
import BudgetRow from "../components/budgets/BudgetRow";
import BudgetTotals from "../components/budgets/BudgetTotals";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import ErrorText from "../components/ui/ErrorText";
import MonthPicker from "../components/ui/MonthPicker";
import PageHeader from "../components/ui/PageHeader";
import Panel from "../components/ui/Panel";
import Segmented from "../components/ui/Segmented";

import { useAction } from "../hooks/useAction";
import { useFinance } from "../hooks/useFinance";
import type { Budget as BudgetRecord } from "../types/finance";
import { addMonths, toMonthKey } from "../utils/date";
import {
  budgetProgress,
  budgetTotals,
  summarizeMonth,
  type BudgetStatus,
} from "../utils/finance";
import { sumMoney } from "../utils/money";

type StatusFilter = "all" | BudgetStatus;

const Budget = () => {
  const { t, format, label } = useLocale();
  const { transactions, budgets, deleteBudget, copyBudgets } = useFinance();
  const copying = useAction();
  const [month, setMonth] = useState(() => toMonthKey(new Date()));
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [form, setForm] = useState<{ budget?: BudgetRecord } | null>(null);
  const [deleting, setDeleting] = useState<BudgetRecord | null>(null);

  const rows = budgetProgress(budgets, transactions, month);
  const totals = budgetTotals(rows);
  const visible = rows.filter(
    (row) => filter === "all" || row.status === filter,
  );
  const lastMonth = addMonths(month, -1);
  const canCopy = budgets.some((b) => b.month === lastMonth);

  return (
    <>
      <PageHeader
        title={t("budget.title")}
        description={t("budget.description")}
      >
        <MonthPicker month={month} onChange={setMonth} />
        <Button onClick={() => setForm({})}>
          <Plus size={18} />
          {t("budget.add")}
        </Button>
      </PageHeader>

      {totals ? (
        <>
          <BudgetTotals
            totals={totals}
            unbudgeted={sumMoney([
              summarizeMonth(transactions, month).expenses,
              -totals.spent,
            ])}
          />
          <Panel
            title={t("budget.byCategory")}
            action={
              <Segmented
                label={t("budget.status")}
                options={(["all", "safe", "warning", "exceeded"] as const).map(
                  (value) => ({ value, label: t(`budget.${value}`) }),
                )}
                value={filter}
                onChange={setFilter}
              />
            }
          >
            {visible.length > 0 ? (
              <ul className="-my-4 divide-y">
                {visible.map((row) => (
                  <BudgetRow
                    key={row.id}
                    budget={row}
                    onEdit={() => setForm({ budget: row })}
                    onDelete={() => setDeleting(row)}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState title={t("budget.noneWithStatus")}>
                {t("budget.noneWithStatusText")}
              </EmptyState>
            )}
          </Panel>
        </>
      ) : (
        <Panel>
          <EmptyState
            title={t("budget.emptyTitle", { month: format.month(month) })}
            action={
              <>
                <Button onClick={() => setForm({})}>{t("budget.add")}</Button>
                {canCopy && (
                  <Button
                    variant="secondary"
                    disabled={copying.pending}
                    onClick={() =>
                      copying.run(() => copyBudgets(lastMonth, month))
                    }
                  >
                    {t("budget.copyFrom", { month: format.month(lastMonth) })}
                  </Button>
                )}
              </>
            }
          >
            {t("budget.emptyText")}
          </EmptyState>
          <ErrorText>{copying.error}</ErrorText>
        </Panel>
      )}

      {form && (
        <BudgetForm
          budget={form.budget}
          month={month}
          onClose={() => setForm(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t("budget.deleteTitle", {
            category: label(deleting.category),
          })}
          description={t("budget.deleteText", {
            month: format.month(deleting.month),
          })}
          confirmLabel={t("budget.delete")}
          onConfirm={() => deleteBudget(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};

export default Budget;
