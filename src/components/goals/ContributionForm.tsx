import { useLocale } from "../../i18n/useLocale";
import { useState, type FormEvent } from "react";
import { useAction } from "../../hooks/useAction";
import { useFinance } from "../../hooks/useFinance";
import type { Goal } from "../../types/finance";
import { goalProgress } from "../../utils/finance";
import { parseAmount } from "../../utils/money";
import Field from "../ui/Field";
import FormActions from "../ui/FormActions";
import Modal from "../ui/Modal";

const ContributionForm = ({
  goal,
  onClose,
}: {
  goal: Goal;
  onClose: () => void;
}) => {
  const { t, language, format, titleOf } = useLocale();
  const { contribute } = useFinance();
  const { pending, error, run } = useAction();
  const [amount, setAmount] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { left } = goalProgress(goal);
  const parsed = parseAmount(amount, language);
  const problem = !parsed
    ? t("validation.amount", { example: format.money(10000) })
    : parsed > left
      ? t("validation.aboveLeft", { amount: format.money(left) })
      : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!parsed || problem) return;
    void run(() => contribute(goal, parsed), onClose);
  };

  return (
    <Modal
      title={t("goals.addMoneyTo", { title: titleOf(goal) })}
      description={t("goals.addMoneyText")}
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field
          label={t("transactionForm.amount")}
          error={submitted ? problem : undefined}
          hint={t("goals.leftHint", { amount: format.money(left) })}
        >
          {(props) => (
            <input
              {...props}
              autoFocus
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          )}
        </Field>
        <FormActions
          submitLabel={t("goals.addMoney")}
          pending={pending}
          error={error}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
};

export default ContributionForm;
