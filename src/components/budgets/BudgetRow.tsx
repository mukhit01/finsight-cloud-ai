import { Trans } from "react-i18next";
import { useLocale } from "../../i18n/useLocale";
import { Pencil, Trash2 } from "lucide-react";

import type { BudgetProgress } from "../../utils/finance";

import Badge from "../ui/Badge";
import IconButton from "../ui/IconButton";
import ProgressBar from "../ui/ProgressBar";
import { BUDGET_STATUS } from "./status";

const BudgetRow = ({
  budget,
  onEdit,
  onDelete,
}: {
  budget: BudgetProgress;
  onEdit: () => void;
  onDelete: () => void;
}) => {
  const { t, format, label } = useLocale();
  const name = label(budget.category);
  const status = BUDGET_STATUS[budget.status];
  return (
    <li className="py-4">
      <div className="mb-2 flex items-start gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="font-semibold">{name}</h3>
          <Badge tone={status.badge}>
            {budget.spent > 0 && budget.left === 0
              ? t("budget.reached")
              : t(`budget.${budget.status}`)}
          </Badge>
        </div>
        <div className="-my-2 ml-auto flex">
          <IconButton
            label={t("budget.editNamed", { category: name })}
            onClick={onEdit}
          >
            <Pencil size={17} />
          </IconButton>
          <IconButton
            label={t("budget.deleteNamed", { category: name })}
            onClick={onDelete}
          >
            <Trash2 size={17} />
          </IconButton>
        </div>
      </div>
      <ProgressBar
        percent={budget.percent}
        label={t("budget.rowProgress", { category: name })}
        tone={status.bar}
      />
      <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm">
        <span className="text-ink-2">
          <Trans
            i18nKey="budget.rowText"
            values={{
              spent: format.money(budget.spent),
              limit: format.money(budget.limit),
              percent: format.percent(budget.percent),
            }}
            components={{ b: <span className="text-ink font-medium" /> }}
          />
        </span>
        <span className="money font-medium">
          {budget.left < 0
            ? t("budget.over", { amount: format.money(-budget.left) })
            : t("budget.left", { amount: format.money(budget.left) })}
        </span>
      </div>
    </li>
  );
};

export default BudgetRow;
