import { useLocale } from "../i18n/useLocale";
import { Plus } from "lucide-react";
import { useState } from "react";
import ContributionForm from "../components/goals/ContributionForm";
import GoalCard from "../components/goals/GoalCard";
import GoalForm from "../components/goals/GoalForm";
import { GOAL_STATUS } from "../components/goals/status";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import Panel from "../components/ui/Panel";
import Segmented from "../components/ui/Segmented";
import { useFinance } from "../hooks/useFinance";
import type { Goal } from "../types/finance";
import { toDateKey } from "../utils/date";
import { goalProgress, type GoalStatus } from "../utils/finance";
import { sumMoney } from "../utils/money";

type StatusFilter = "all" | GoalStatus;

const Goals = () => {
  const { t, format, titleOf } = useLocale();
  const { goals, transactions, deleteGoal } = useFinance();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [form, setForm] = useState<{ goal?: Goal } | null>(null);
  const [contributing, setContributing] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const today = toDateKey(new Date());

  const count = (status: GoalStatus) =>
    goals.filter((goal) => goalProgress(goal).status === status).length;
  const statuses = Object.keys(GOAL_STATUS) as GoalStatus[];
  const filters: { value: StatusFilter; label: string }[] = [
    {
      value: "all",
      label: t("goals.withCount", {
        label: t("goals.all"),
        count: goals.length,
      }),
    },
    ...statuses.map((status) => ({
      value: status,
      label: t("goals.withCount", {
        label: t(`goals.${status}`),
        count: count(status),
      }),
    })),
  ];
  const visible = goals.filter(
    (goal) => filter === "all" || goalProgress(goal).status === filter,
  );

  const deletionNote = (goal: Goal) => {
    const returned = sumMoney(
      transactions
        .filter((item) => item.goalId === goal.id)
        .map((item) => item.amount),
    );
    return returned > 0
      ? t("goals.deleteText", { amount: format.money(returned) })
      : t("common.cannotUndo");
  };

  return (
    <>
      <PageHeader title={t("goals.title")} description={t("goals.description")}>
        <Button onClick={() => setForm({})}>
          <Plus size={18} />
          {t("goals.add")}
        </Button>
      </PageHeader>

      {goals.length === 0 ? (
        <Panel>
          <EmptyState
            title={t("goals.emptyTitle")}
            action={
              <Button onClick={() => setForm({})}>{t("goals.add")}</Button>
            }
          >
            {t("goals.emptyText")}
          </EmptyState>
        </Panel>
      ) : (
        <>
          <Segmented
            label={t("goals.status")}
            options={filters}
            value={filter}
            onChange={setFilter}
            className="mb-4"
          />
          {visible.length === 0 ? (
            <Panel>
              <EmptyState title={t("goals.noneWithStatus")}>
                {t("goals.noneWithStatusText")}
              </EmptyState>
            </Panel>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  today={today}
                  onContribute={() => setContributing(goal)}
                  onEdit={() => setForm({ goal })}
                  onDelete={() => setDeleting(goal)}
                />
              ))}
            </ul>
          )}
        </>
      )}

      {form && <GoalForm goal={form.goal} onClose={() => setForm(null)} />}
      {contributing && (
        <ContributionForm
          goal={contributing}
          onClose={() => setContributing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={t("goals.deleteTitle", { title: titleOf(deleting) })}
          description={deletionNote(deleting)}
          confirmLabel={t("goals.delete")}
          onConfirm={() => deleteGoal(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};

export default Goals;
