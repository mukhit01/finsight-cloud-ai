import { useLocale } from "../../i18n/useLocale";
import { titleFields } from "../../utils/titleFields";
import { useState, type FormEvent } from "react";
import { categoriesFor, PAYMENT_METHODS } from "../../config/categories";
import { useAction } from "../../hooks/useAction";
import { useFinance } from "../../hooks/useFinance";
import type { Transaction } from "../../types/finance";
import { isDateKey, toDateKey } from "../../utils/date";
import { parseAmount } from "../../utils/money";
import DateField from "../ui/DateField";
import Field from "../ui/Field";
import FormActions from "../ui/FormActions";
import Modal from "../ui/Modal";
import OptionList from "../ui/OptionList";
import Segmented from "../ui/Segmented";

type EntryType = "Income" | "Expense";

/** Keeps an older stored value selectable even if it left the list. */
const withCurrent = (values: string[], value?: string) =>
  !value || values.includes(value) ? values : [...values, value];

/** Adds a transaction, or edits the one passed in. */
const TransactionForm = ({
  transaction,
  onClose,
}: {
  transaction?: Transaction;
  onClose: () => void;
}) => {
  const { t, language, format, label, titleOf } = useLocale();
  const { saveTransaction } = useFinance();
  const { pending, error, run } = useAction();

  const [type, setType] = useState<EntryType>(
    transaction?.type === "Income" ? "Income" : "Expense",
  );
  const [amount, setAmount] = useState(
    transaction ? format.amountInput(transaction.amount) : "",
  );
  const [title, setTitle] = useState(transaction ? titleOf(transaction) : "");
  const [category, setCategory] = useState(transaction?.category ?? "");
  const [method, setMethod] = useState(transaction?.paymentMethod ?? "card");
  const [date, setDate] = useState(transaction?.date ?? toDateKey(new Date()));
  const [note, setNote] = useState(transaction?.note ?? "");
  const [submitted, setSubmitted] = useState(false);

  const parsed = parseAmount(amount, language);
  const errors = {
    amount: parsed
      ? undefined
      : t("validation.amount", { example: format.money(4500) }),
    title: title.trim() ? undefined : t("validation.title"),
    category: category ? undefined : t("validation.category"),
    date: isDateKey(date) ? undefined : t("validation.date"),
  };
  const shown: Partial<typeof errors> = submitted ? errors : {};

  const changeType = (next: EntryType) => {
    setType(next);
    // Income and expense categories differ, so the old choice no longer fits.
    setCategory(next === transaction?.type ? transaction.category : "");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!parsed || Object.values(errors).some(Boolean)) return;
    void run(
      () =>
        saveTransaction({
          ...transaction,
          id: transaction?.id ?? crypto.randomUUID(),
          createdAt: transaction?.createdAt ?? new Date().toISOString(),
          type,
          amount: parsed,
          ...titleFields(transaction, titleOf, title),
          category,
          paymentMethod: method,
          date,
          note: note.trim(),
        }),
      onClose,
    );
  };

  const categories = withCurrent(
    categoriesFor(type),
    transaction?.type === type ? transaction.category : undefined,
  );

  const toOption = (value: string) => ({ value, label: label(value) });

  return (
    <Modal
      title={transaction ? t("transactions.edit") : t("transactions.add")}
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Segmented
          label={t("transactionForm.type")}
          options={[
            { value: "Expense", label: t("types.Expense") },
            { value: "Income", label: t("types.Income") },
          ]}
          value={type}
          onChange={changeType}
          className="w-full"
        />
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("transactionForm.amount")} error={shown.amount}>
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
          <Field label={t("transactions.date")} error={shown.date}>
            {(props) => (
              <DateField {...props} value={date} onChange={setDate} />
            )}
          </Field>
        </div>
        <Field label={t("transactions.descriptionField")} error={shown.title}>
          {(props) => (
            <input
              {...props}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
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
                    ...categories.map(toOption),
                  ]}
                />
              </select>
            )}
          </Field>
          <Field label={t("transactionForm.paymentMethod")}>
            {(props) => (
              <select
                {...props}
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <OptionList
                  options={withCurrent(
                    PAYMENT_METHODS,
                    transaction?.paymentMethod,
                  ).map(toOption)}
                />
              </select>
            )}
          </Field>
        </div>
        <Field label={t("transactionForm.note")}>
          {(props) => (
            <input
              {...props}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
        <FormActions
          submitLabel={
            transaction ? t("common.saveChanges") : t("transactions.add")
          }
          pending={pending}
          error={error}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
};

export default TransactionForm;
