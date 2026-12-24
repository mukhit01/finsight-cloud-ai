import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { useState, type ComponentProps } from "react";
import { DayPicker } from "react-day-picker";
import { enGB, kk, ru } from "react-day-picker/locale";
import { useLocale } from "../../i18n/useLocale";
import { cn } from "../../lib/utils";
import type { DateKey } from "../../types/finance";
import { fromDateKey, isDateKey, toDateKey } from "../../utils/date";
import Button from "./Button";

const LOCALES = { ru, kk, en: enGB };

const CELL = "size-10 p-0 text-center";

const CLASSES: ComponentProps<typeof DayPicker>["classNames"] = {
  months: "relative",
  nav: "absolute top-0 right-0 flex",
  button_previous:
    "text-ink-2 hover:bg-sunk inline-flex size-10 items-center justify-center rounded-lg",
  button_next:
    "text-ink-2 hover:bg-sunk inline-flex size-10 items-center justify-center rounded-lg",
  chevron: "size-4 fill-current",
  month_caption: "mb-2 flex h-10 items-center",
  dropdowns: "flex gap-1",
  dropdown_root:
    "hover:bg-sunk has-focus-visible:outline-brand relative rounded-lg has-focus-visible:outline-2",
  dropdown: "absolute inset-0 w-full opacity-0",
  caption_label:
    "flex h-9 items-center gap-1.5 px-2 font-medium capitalize [&_svg]:size-3",
  weekday: "text-ink-2 h-8 text-sm font-normal",
  day: CELL,
  day_button: "hover:bg-sunk size-10 rounded-lg tabular-nums",
  outside: "text-ink-2 opacity-60",
  today: "text-brand font-bold",
  selected:
    "[&>button]:bg-brand [&>button]:text-on-brand [&>button]:hover:bg-brand-hover",
};

/**
 * A date picker in the interface language. The browser's own picker always
 * uses the browser's language instead.
 */
const DateField = ({
  value,
  onChange,
  clearable = false,
  className,
  ...rest
}: Omit<ComponentProps<"button">, "value" | "onChange"> & {
  /** "YYYY-MM-DD", or an empty string for no date. */
  value: DateKey | "";
  onChange: (value: DateKey | "") => void;
  clearable?: boolean;
}) => {
  const { t, language, format } = useLocale();
  const [open, setOpen] = useState(false);
  const selected = isDateKey(value) ? fromDateKey(value) : undefined;
  const year = new Date().getFullYear();

  const choose = (next: DateKey | "") => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        {...rest}
        className={cn(
          className,
          "flex items-center justify-between gap-2 text-left",
        )}
      >
        <span className={cn("truncate", !selected && "text-ink-2")}>
          {selected ? format.day(value) : t("common.chooseDate")}
        </span>
        <CalendarDays
          size={17}
          className="text-ink-2 shrink-0 max-[400px]:hidden"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          aria-label={t("common.chooseDate")}
          className="bg-panel z-60 rounded-xl border p-3 shadow-lg focus:outline-none"
        >
          <DayPicker
            mode="single"
            required={!clearable}
            autoFocus
            showOutsideDays
            captionLayout="dropdown"
            locale={LOCALES[language]}
            startMonth={new Date(year - 10, 0)}
            endMonth={new Date(year + 20, 11)}
            defaultMonth={selected}
            selected={selected}
            onSelect={(date?: Date) => choose(date ? toDateKey(date) : "")}
            classNames={CLASSES}
          />
          {clearable && selected && (
            <Button
              variant="secondary"
              className="mt-2 h-10 w-full"
              onClick={() => choose("")}
            >
              {t("common.clearDate")}
            </Button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default DateField;
