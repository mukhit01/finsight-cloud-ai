import { useLocale } from "../../i18n/useLocale";
import { Search } from "lucide-react";
import {
  categoriesFor,
  GOAL_PAYMENT_METHOD,
  PAYMENT_METHODS,
} from "../../config/categories";
import type { TransactionType } from "../../types/finance";
import {
  NO_FILTERS,
  type TransactionFilters,
} from "../../utils/filterTransactions";
import Button from "../ui/Button";
import OptionList, { type Option } from "../ui/OptionList";

const FilterBar = ({
  filters,
  onChange,
}: {
  filters: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
}) => {
  const { t, label } = useLocale();
  const named = (all: string, values: string[]): Option[] => [
    { value: "", label: all },
    ...values.map((value) => ({ value, label: label(value) })),
  ];
  const types: TransactionType[] = ["Income", "Expense", "Goal"];
  const categories = filters.type
    ? categoriesFor(filters.type as TransactionType)
    : types.flatMap(categoriesFor);
  const active = Object.values(filters).some(Boolean);

  return (
    <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
      <div className="relative col-span-full">
        <Search
          size={18}
          className="text-ink-2 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        />
        <input
          type="search"
          aria-label={t("transactions.search")}
          placeholder={t("transactions.searchPlaceholder")}
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="field pl-10"
        />
      </div>
      <select
        aria-label={t("transactionForm.type")}
        value={filters.type}
        onChange={(e) =>
          // A category belongs to one type, so start that choice again.
          onChange({ ...filters, type: e.target.value, category: "" })
        }
        className="field"
      >
        <OptionList
          options={[
            { value: "", label: t("transactions.allTypes") },
            ...types.map((type) => ({
              value: type,
              label: t(`types.${type}`),
            })),
          ]}
        />
      </select>
      <select
        aria-label={t("transactions.category")}
        value={filters.category}
        onChange={(e) => onChange({ ...filters, category: e.target.value })}
        className="field"
      >
        <OptionList
          options={named(t("transactions.allCategories"), categories)}
        />
      </select>
      <select
        aria-label={t("transactions.method")}
        value={filters.method}
        onChange={(e) => onChange({ ...filters, method: e.target.value })}
        className="field"
      >
        <OptionList
          options={named(t("transactions.allMethods"), [
            ...PAYMENT_METHODS,
            GOAL_PAYMENT_METHOD,
          ])}
        />
      </select>
      <Button
        variant="secondary"
        disabled={!active}
        onClick={() => onChange(NO_FILTERS)}
      >
        {t("common.clearFilters")}
      </Button>
    </div>
  );
};

export default FilterBar;
