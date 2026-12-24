import { useLocale } from "../i18n/useLocale";
import { Database, Moon, Sun, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import ConfirmDialog from "../components/ui/ConfirmDialog";

import { useDemoData } from "../hooks/useDemoData";
import { useFinance } from "../hooks/useFinance";
import { cn } from "../lib/utils";
import { isDarkTheme, setDarkTheme } from "../utils/theme";

const ITEM =
  "flex h-10 cursor-pointer items-center gap-3 rounded-md px-3 outline-none data-highlighted:bg-sunk";

/** The demo identity, with the settings that apply to the whole app. */
const AccountMenu = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useLocale();
  const { hasDemoData, removeDemoData } = useFinance();
  const { load, dialog } = useDemoData();
  const [dark, setDark] = useState(isDarkTheme);
  const [removing, setRemoving] = useState(false);

  const toggleTheme = () => {
    setDarkTheme(!dark);
    setDark(!dark);
  };

  return (
    <>
      <DropdownMenu.Root onOpenChange={() => setDark(isDarkTheme())}>
        <DropdownMenu.Trigger
          aria-label={t("account.openSettings")}
          className={cn(
            "hover:bg-side-active flex items-center gap-3 rounded-lg p-2 text-left text-white focus-visible:outline-white",
            !compact && "w-full",
          )}
        >
          <span className="bg-side-active grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold">
            {t("account.initials")}
          </span>
          {!compact && (
            <span className="min-w-0">
              <span className="block font-medium">{t("account.name")}</span>
              <span className="text-side-ink block text-sm">
                {t("account.settings")}
              </span>
            </span>
          )}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="start"
            sideOffset={6}
            collisionPadding={12}
            className="bg-panel z-50 min-w-60 rounded-xl border p-1.5 shadow-lg"
          >
            <DropdownMenu.Item className={ITEM} onSelect={toggleTheme}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
              {dark ? t("account.lightTheme") : t("account.darkTheme")}
            </DropdownMenu.Item>
            {hasDemoData ? (
              <DropdownMenu.Item
                className={cn(ITEM, "text-negative")}
                onSelect={() => setRemoving(true)}
              >
                <Trash2 size={18} />
                {t("demoData.remove")}
              </DropdownMenu.Item>
            ) : (
              <DropdownMenu.Item className={ITEM} onSelect={load}>
                <Database size={18} />
                {t("demoData.load")}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {dialog}
      {removing && (
        <ConfirmDialog
          title={t("demoData.removeTitle")}
          description={t("demoData.removeText")}
          confirmLabel={t("demoData.remove")}
          onConfirm={removeDemoData}
          onClose={() => setRemoving(false)}
        />
      )}
    </>
  );
};

export default AccountMenu;
