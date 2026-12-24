import { useLocale } from "../../i18n/useLocale";
import { cn } from "../../lib/utils";
import type { Transaction } from "../../types/finance";

/** An amount with its direction: "+650 000 ₸" or "−32 800 ₸". */
const Amount = ({ transaction: t }: { transaction: Transaction }) => {
  const { format } = useLocale();
  const income = t.type === "Income";
  return (
    <span className={cn("money font-medium", income && "text-positive")}>
      {format.signedMoney(income ? t.amount : -t.amount)}
    </span>
  );
};

export default Amount;
