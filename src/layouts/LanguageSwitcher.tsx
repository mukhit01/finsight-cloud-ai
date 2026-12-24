import { Check, ChevronDown, Languages } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { changeLanguage } from "../i18n";
import { isLanguage, LANGUAGES } from "../i18n/languages";
import { useLocale } from "../i18n/useLocale";
import { cn } from "../lib/utils";

/** Changes the interface language at once, without a reload. */
const LanguageSwitcher = ({ className }: { className?: string }) => {
  const { t, language } = useLocale();
  const current = LANGUAGES.find((item) => item.code === language)?.name;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`${t("language.label")}: ${current}`}
        className={cn(
          "flex h-10 items-center gap-2 rounded-lg px-3 font-medium transition-colors",
          className,
        )}
      >
        <Languages size={18} />
        {current}
        <ChevronDown size={16} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="bg-panel z-50 min-w-44 rounded-xl border p-1.5 shadow-lg"
        >
          <DropdownMenu.RadioGroup
            value={language}
            onValueChange={(value) =>
              isLanguage(value) && changeLanguage(value)
            }
          >
            {LANGUAGES.map(({ code, name }) => (
              <DropdownMenu.RadioItem
                key={code}
                value={code}
                lang={code}
                className="data-highlighted:bg-sunk flex h-10 cursor-pointer items-center justify-between gap-4 rounded-md px-3 outline-none data-[state=checked]:font-semibold"
              >
                {name}
                <DropdownMenu.ItemIndicator>
                  <Check size={17} className="text-brand" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};

export default LanguageSwitcher;
