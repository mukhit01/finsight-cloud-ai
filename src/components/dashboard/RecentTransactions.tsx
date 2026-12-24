import { useLocale } from "../../i18n/useLocale";
import { Link } from "react-router-dom";
import type { Transaction } from "../../types/finance";
import { newestFirst } from "../../utils/finance";
import Amount from "../transactions/Amount";
import Panel from "../ui/Panel";

const RecentTransactions = ({
  transactions,
  className,
}: {
  transactions: Transaction[];
  className?: string;
}) => {
  const { t: translate, format, label, titleOf } = useLocale();
  return (
    <Panel
      title={translate("dashboard.recent")}
      className={className}
      action={
        <Link
          to="/transactions"
          className="text-brand font-medium underline-offset-4 hover:underline"
        >
          {translate("dashboard.seeAll")}
        </Link>
      }
    >
      <ul className="-my-3 divide-y">
        {newestFirst(transactions)
          .slice(0, 6)
          .map((t) => (
            <li key={t.id} className="flex justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{titleOf(t)}</p>
                <p className="text-ink-2 truncate text-sm">
                  {label(t.category)}, {format.day(t.date)}
                </p>
              </div>
              <Amount transaction={t} />
            </li>
          ))}
      </ul>
    </Panel>
  );
};

export default RecentTransactions;
