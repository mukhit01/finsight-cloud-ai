import { useLocale } from "../i18n/useLocale";
import { Plus } from "lucide-react";
import { useState } from "react";
import FilterBar from "../components/transactions/FilterBar";
import TransactionForm from "../components/transactions/TransactionForm";
import TransactionList from "../components/transactions/TransactionList";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import MonthPicker from "../components/ui/MonthPicker";
import PageHeader from "../components/ui/PageHeader";
import OptionList from "../components/ui/OptionList";
import Panel from "../components/ui/Panel";
import Segmented from "../components/ui/Segmented";
import { useFinance } from "../hooks/useFinance";
import type { Transaction } from "../types/finance";
import { toMonthKey } from "../utils/date";
import { filterTransactions, NO_FILTERS } from "../utils/filterTransactions";
import { inMonth, sortTransactions, type SortOrder } from "../utils/finance";

const PAGE_SIZE = 50;

type Scope = "month" | "all";

const Transactions = () => {
  const { t, format, label, titleOf } = useLocale();
  const { transactions, deleteTransaction } = useFinance();
  const [scope, setScope] = useState<Scope>("month");
  const [month, setMonth] = useState(() => toMonthKey(new Date()));
  const [filters, setFilters] = useState(NO_FILTERS);
  const [order, setOrder] = useState<SortOrder>("newest");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [form, setForm] = useState<{ transaction?: Transaction } | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const inScope = scope === "all" ? transactions : inMonth(transactions, month);
  const searchText = (item: Transaction) =>
    [
      titleOf(item),
      item.note,
      label(item.category),
      label(item.paymentMethod),
    ].join(" ");
  const results = sortTransactions(
    filterTransactions(inScope, filters, searchText),
    order,
  );

  return (
    <>
      <PageHeader
        title={t("transactions.title")}
        description={t("transactions.description")}
      >
        <Button onClick={() => setForm({})}>
          <Plus size={18} />
          {t("transactions.add")}
        </Button>
      </PageHeader>

      <div className="mb-3 flex flex-wrap gap-2">
        <Segmented
          label={t("transactions.timeRange")}
          options={[
            { value: "month", label: t("transactions.byMonth") },
            { value: "all", label: t("transactions.allTime") },
          ]}
          value={scope}
          onChange={setScope}
        />
        {scope === "month" && <MonthPicker month={month} onChange={setMonth} />}
      </div>
      <FilterBar filters={filters} onChange={setFilters} />

      <Panel>
        {results.length > 0 ? (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p role="status" className="text-ink-2 text-sm">
                {t("common.transactionCount", { count: results.length })}
              </p>
              <select
                aria-label={t("transactions.sort")}
                value={order}
                onChange={(e) => setOrder(e.target.value as SortOrder)}
                className="field w-auto"
              >
                <OptionList
                  options={[
                    { value: "newest", label: t("transactions.sortNewest") },
                    { value: "oldest", label: t("transactions.sortOldest") },
                    { value: "largest", label: t("transactions.sortLargest") },
                    {
                      value: "smallest",
                      label: t("transactions.sortSmallest"),
                    },
                  ]}
                />
              </select>
            </div>
            <TransactionList
              transactions={results.slice(0, limit)}
              onEdit={(transaction) => setForm({ transaction })}
              onDelete={setDeleting}
            />
            {results.length > limit && (
              <div className="mt-4 text-center">
                <Button
                  variant="secondary"
                  onClick={() => setLimit(limit + PAGE_SIZE)}
                >
                  {t("common.showMore")}
                </Button>
              </div>
            )}
          </>
        ) : inScope.length > 0 ? (
          <EmptyState
            title={t("transactions.noMatches")}
            action={
              <Button
                variant="secondary"
                onClick={() => setFilters(NO_FILTERS)}
              >
                {t("common.clearFilters")}
              </Button>
            }
          >
            {t("transactions.noMatchesText")}
          </EmptyState>
        ) : (
          <EmptyState
            title={
              scope === "month"
                ? t("transactions.emptyMonth")
                : t("transactions.emptyAll")
            }
          >
            {t("transactions.emptyText")}
          </EmptyState>
        )}
      </Panel>

      {form && (
        <TransactionForm
          transaction={form.transaction}
          onClose={() => setForm(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t("transactions.deleteTitle")}
          description={t(
            deleting.type === "Goal"
              ? "transactions.deleteGoalText"
              : "transactions.deleteText",
            {
              title: titleOf(deleting),
              amount: format.money(deleting.amount),
              date: format.day(deleting.date),
            },
          )}
          confirmLabel={t("transactions.delete")}
          onConfirm={() => deleteTransaction(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};

export default Transactions;
