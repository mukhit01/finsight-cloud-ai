import { useLocale } from "../../i18n/useLocale";
import { titleFields } from "../../utils/titleFields";
import { useState, type FormEvent } from "react";
import { useAction } from "../../hooks/useAction";
import { useFinance } from "../../hooks/useFinance";
import type { Goal } from "../../types/finance";
import { isDateKey } from "../../utils/date";
import { parseAmount } from "../../utils/money";
import DateField from "../ui/DateField";
import Field from "../ui/Field";
import FormActions from "../ui/FormActions";
import Modal from "../ui/Modal";

/** Adds a goal, or edits the one passed in. */
const GoalForm = ({ goal, onClose }: { goal?: Goal; onClose: () => void }) => {
  const { t, language, format, titleOf } = useLocale();
  const { saveGoal } = useFinance();
  const { pending, error, run } = useAction();
  const [title, setTitle] = useState(goal ? titleOf(goal) : "");
  const [target, setTarget] = useState(
    goal ? format.amountInput(goal.targetAmount) : "",
  );
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [submitted, setSubmitted] = useState(false);

  const saved = goal?.savedAmount ?? 0;
  const parsed = parseAmount(target, language);
  const errors = {
    title: title.trim() ? undefined : t("validation.goalName"),
    target: !parsed
      ? t("validation.amount", { example: format.money(300000) })
      : parsed < saved
        ? t("validation.belowSaved", { amount: format.money(saved) })
        : undefined,
    deadline:
      !deadline || isDateKey(deadline) ? undefined : t("validation.date"),
  };
  const shown: Partial<typeof errors> = submitted ? errors : {};

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!parsed || Object.values(errors).some(Boolean)) return;
    void run(
      () =>
        saveGoal({
          id: goal?.id ?? crypto.randomUUID(),
          createdAt: goal?.createdAt ?? new Date().toISOString(),
          ...titleFields(goal, titleOf, title),
          targetAmount: parsed,
          savedAmount: saved,
          deadline: deadline || undefined,
        }),
      onClose,
    );
  };

  return (
    <Modal title={goal ? t("goals.edit") : t("goals.add")} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label={t("goals.name")} error={shown.title}>
          {(props) => (
            <input
              {...props}
              autoFocus
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("goals.target")} error={shown.target}>
            {(props) => (
              <input
                {...props}
                inputMode="decimal"
                autoComplete="off"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            )}
          </Field>
          <Field label={t("goals.deadline")} error={shown.deadline}>
            {(props) => (
              <DateField
                {...props}
                clearable
                value={deadline}
                onChange={setDeadline}
              />
            )}
          </Field>
        </div>
        <FormActions
          submitLabel={goal ? t("common.saveChanges") : t("goals.add")}
          pending={pending}
          error={error}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
};

export default GoalForm;
