import { useLocale } from "../../i18n/useLocale";
import { useState, type FormEvent } from "react";
import { EXPENSE_CATEGORIES } from "../../config/categories";
import { useAction } from "../../hooks/useAction";
import { useFinance } from "../../hooks/useFinance";
import type { Budget, MonthKey } from "../../types/finance";

import { parseAmount } from "../../utils/money";
import Field from "../ui/Field";
import FormActions from "../ui/FormActions";
import Modal from "../ui/Modal";
import OptionList from "../ui/OptionList";

/** Adds a budget to the month being viewed, or edits the one passed in. */
const BudgetForm = ({
  budget,
  month,
  onClose,
}: {
  budget?: Budget;
  month: MonthKey;
  onClose: () => void;
}) => {
  const { t, language, format, label } = useLocale();
  const { budgets, saveBudget } = useFinance();
  const { pending, error, run } = useAction();
  const [category, setCategory] = useState(budget?.category ?? "");
  const [limit, setLimit] = useState(
    budget ? format.amountInput(budget.limit) : "",
  );
  const [submitted, setSubmitted] = useState(false);

  const taken = budgets.some(
    (b) => b.month === month && b.category === category && b.id !== budget?.id,
  );
  const parsed = parseAmount(limit, language);
  const errors = {
    category: !category
      ? t("validation.category")
      : taken
        ? t("validation.budgetTaken", { category: label(category) })
        : undefined,
    limit: parsed
      ? undefined
      : t("validation.amount", { example: format.money(50000) }),
  };
  const shown: Partial<typeof errors> = submitted ? errors : {};

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!parsed || errors.category) return;
    void run(
      () =>
        saveBudget({
          id: budget?.id ?? crypto.randomUUID(),
          createdAt: budget?.createdAt ?? new Date().toISOString(),
          category,
          limit: parsed,
          month,
        }),
      onClose,
    );
  };

  return (
    <Modal
      title={budget ? t("budget.edit") : t("budget.add")}
      description={t("budget.appliesTo", { month: format.month(month) })}
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label={t("transactions.category")} error={shown.category}>
          {(props) => (
            <select
              {...props}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <OptionList
                options={[
                  { value: "", label: t("common.chooseOne") },
                  ...EXPENSE_CATEGORIES.map((value) => ({
                    value,
                    label: label(value),
                  })),
                ]}
              />
            </select>
          )}
        </Field>
        <Field label={t("budget.limit")} error={shown.limit}>
          {(props) => (
            <input
              {...props}
              inputMode="decimal"
              autoComplete="off"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          )}
        </Field>
        <FormActions
          submitLabel={budget ? t("common.saveChanges") : t("budget.add")}
          pending={pending}
          error={error}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
};

export default BudgetForm;
