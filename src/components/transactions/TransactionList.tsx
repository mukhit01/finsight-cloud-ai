import { useLocale } from "../../i18n/useLocale";
import { Pencil, Trash2 } from "lucide-react";
import type { Transaction } from "../../types/finance";
import IconButton from "../ui/IconButton";
import Amount from "./Amount";

interface Props {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

const Actions = ({
  transaction: t,
  onEdit,
  onDelete,
}: Omit<Props, "transactions"> & { transaction: Transaction }) => {
  const { t: translate, titleOf } = useLocale();
  return (
    <div className="flex justify-end">
      {/* Contributions are changed from their goal, which keeps totals right. */}
      {t.type !== "Goal" && (
        <IconButton
          label={translate("transactions.editNamed", { title: titleOf(t) })}
          onClick={() => onEdit(t)}
        >
          <Pencil size={17} />
        </IconButton>
      )}
      <IconButton
        label={translate("transactions.deleteNamed", { title: titleOf(t) })}
        onClick={() => onDelete(t)}
      >
        <Trash2 size={17} />
      </IconButton>
    </div>
  );
};

/** A table where there is room for every column, and a list elsewhere. */
const TransactionList = ({ transactions, ...actions }: Props) => {
  const { t: translate, format, label, titleOf } = useLocale();
  return (
    <div className="@container">
      <table className="w-full text-left @max-4xl:hidden">
        <thead className="text-ink-2 text-sm">
          <tr className="border-b *:pb-3 *:font-medium">
            <th>{translate("transactions.date")}</th>
            <th>{translate("transactions.descriptionField")}</th>
            <th>{translate("transactions.category")}</th>
            <th>{translate("transactions.method")}</th>
            <th className="text-right">{translate("transactions.amount")}</th>
            <th>
              <span className="sr-only">
                {translate("transactions.actions")}
              </span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {transactions.map((t) => (
            <tr key={t.id} className="*:py-2 *:pr-4">
              <td className="text-ink-2 whitespace-nowrap">
                {format.day(t.date)}
              </td>
              <td className="max-w-64">
                <p className="truncate font-medium">{titleOf(t)}</p>
                {t.note && (
                  <p title={t.note} className="text-ink-2 truncate text-sm">
                    {t.note}
                  </p>
                )}
              </td>
              <td>{label(t.category)}</td>
              <td className="text-ink-2">{label(t.paymentMethod)}</td>
              <td className="text-right">
                <Amount transaction={t} />
              </td>
              <td className="w-20 pr-0!">
                <Actions transaction={t} {...actions} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y @4xl:hidden">
        {transactions.map((t) => (
          <li key={t.id} className="py-3">
            <div className="flex justify-between gap-3">
              <p className="min-w-0 font-medium wrap-anywhere">{titleOf(t)}</p>
              <Amount transaction={t} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="text-ink-2 min-w-0 text-sm">
                <p>
                  {label(t.category)}, {label(t.paymentMethod)}
                </p>
                <p>{format.day(t.date)}</p>
                {t.note && <p className="wrap-anywhere">{t.note}</p>}
              </div>
              <Actions transaction={t} {...actions} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TransactionList;
