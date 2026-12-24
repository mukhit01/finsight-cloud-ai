import { useLocale } from "../i18n/useLocale";
import { Plus } from "lucide-react";
import { useState } from "react";
import FlowPanel from "../components/dashboard/FlowPanel";
import Overview from "../components/dashboard/Overview";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import TransactionForm from "../components/transactions/TransactionForm";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import Panel from "../components/ui/Panel";
import { useDemoData } from "../hooks/useDemoData";
import { useFinance } from "../hooks/useFinance";
import { monthOf, toDateKey } from "../utils/date";

const Dashboard = () => {
  const { t, format } = useLocale();
  const { transactions } = useFinance();
  const { load, pending, dialog } = useDemoData();
  const [adding, setAdding] = useState(false);
  const today = toDateKey(new Date());
  const month = monthOf(today);

  return (
    <>
      <PageHeader
        title={t("dashboard.title")}
        description={format.monthTitle(month)}
      >
        <Button onClick={() => setAdding(true)}>
          <Plus size={18} />
          {t("transactions.add")}
        </Button>
      </PageHeader>

      <div className="grid gap-4">
        <Overview transactions={transactions} month={month} />
        {transactions.length === 0 ? (
          <Panel>
            <EmptyState
              title={t("dashboard.emptyTitle")}
              action={
                <>
                  <Button onClick={() => setAdding(true)}>
                    {t("transactions.add")}
                  </Button>
                  <Button variant="secondary" disabled={pending} onClick={load}>
                    {pending ? t("demoData.loading") : t("demoData.load")}
                  </Button>
                </>
              }
            >
              {t("dashboard.emptyText")}
            </EmptyState>
          </Panel>
        ) : (
          <div className="grid gap-4 xl:grid-cols-5">
            <FlowPanel
              transactions={transactions}
              today={today}
              className="xl:col-span-3"
            />
            <RecentTransactions
              transactions={transactions}
              className="xl:col-span-2"
            />
          </div>
        )}
      </div>

      {dialog}
      {adding && <TransactionForm onClose={() => setAdding(false)} />}
    </>
  );
};

export default Dashboard;
