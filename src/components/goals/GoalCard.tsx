import { Trans } from "react-i18next";
import { useLocale } from "../../i18n/useLocale";
import { Check, Pencil, Trash2 } from "lucide-react";
import type { DateKey, Goal } from "../../types/finance";
import { goalProgress } from "../../utils/finance";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import ProgressBar from "../ui/ProgressBar";
import { GOAL_STATUS } from "./status";

const GoalCard = ({
  goal,
  today,
  onContribute,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  today: DateKey;
  onContribute: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) => {
  const { status, percent, left } = goalProgress(goal);
  const { t, format, titleOf } = useLocale();
  const title = titleOf(goal);
  const done = status === "completed";
  const date = goal.deadline && format.day(goal.deadline);
  const late = goal.deadline !== undefined && goal.deadline < today && !done;
  return (
    <li className="bg-panel flex min-w-0 flex-col rounded-xl border p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold wrap-anywhere">{title}</h2>
          <p className="text-ink-2 text-sm">
            {date
              ? t(late ? "goals.wasDue" : "goals.due", { date })
              : t("goals.noDeadline")}
          </p>
        </div>
        <Badge tone={GOAL_STATUS[status]}>
          {done && <Check size={15} className="mr-1" />}
          {t(`goals.${status}`)}
        </Badge>
      </div>
      <p className="text-ink-2 mb-3">
        <Trans
          i18nKey="goals.savedOf"
          values={{
            saved: format.money(goal.savedAmount),
            target: format.money(goal.targetAmount),
          }}
          components={{
            b: <span className="money text-ink text-xl font-semibold" />,
          }}
        />
      </p>
      <ProgressBar
        percent={percent}
        label={t("goals.progress", { title })}
        tone={done ? "positive" : "brand"}
      />
      <p className="text-ink-2 mt-2 mb-4 flex flex-wrap justify-between gap-x-3 text-sm">
        <span>
          {t("goals.percentSaved", { percent: format.percent(percent) })}
        </span>
        <span className="money">
          {done
            ? t("goals.reached")
            : t("goals.toGo", { amount: format.money(left) })}
        </span>
      </p>
      <div className="mt-auto flex items-center justify-between">
        {done ? (
          <span />
        ) : (
          <Button variant="secondary" onClick={onContribute}>
            {t("goals.addMoney")}
          </Button>
        )}
        <div className="flex">
          <IconButton label={t("goals.editNamed", { title })} onClick={onEdit}>
            <Pencil size={17} />
          </IconButton>
          <IconButton
            label={t("goals.deleteNamed", { title })}
            onClick={onDelete}
          >
            <Trash2 size={17} />
          </IconButton>
        </div>
      </div>
    </li>
  );
};

export default GoalCard;
