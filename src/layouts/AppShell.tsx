import { useLocale } from "../i18n/useLocale";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { APP_NAME } from "../config/app";
import { cn } from "../lib/utils";
import AccountMenu from "./AccountMenu";
import LanguageSwitcher from "./LanguageSwitcher";
import { NAV_ITEMS } from "./navigation";

const Brand = ({ compact = false }: { compact?: boolean }) => (
  <span className="flex items-center gap-3">
    <img src="/favicon.svg" alt="" className="size-9" />
    <span className={compact ? "sr-only" : "text-lg font-semibold text-white"}>
      {APP_NAME}
    </span>
  </span>
);

const Sidebar = () => {
  const { t } = useLocale();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside
      className={cn(
        "bg-side sticky top-0 hidden h-dvh shrink-0 flex-col p-3 md:flex",
        collapsed ? "w-19" : "w-60",
      )}
    >
      <div className="px-2 pt-2 pb-6">
        <Brand compact={collapsed} />
      </div>
      <nav aria-label={t("nav.main")} className="grid gap-1">
        {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
          <NavLink
            key={key}
            to={to}
            end={to === "/"}
            title={collapsed ? t(`nav.${key}`) : undefined}
            className={({ isActive }) =>
              cn(
                "flex h-11 items-center gap-3 rounded-lg px-4 font-medium transition-colors focus-visible:outline-white",
                isActive
                  ? "bg-side-active text-white"
                  : "text-side-ink hover:text-white",
              )
            }
          >
            <Icon size={20} className="shrink-0" />
            <span className={collapsed ? "sr-only" : undefined}>
              {t(`nav.${key}`)}
            </span>
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto grid gap-1">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? t("nav.expand") : undefined}
          className="text-side-ink flex h-11 items-center gap-3 rounded-lg px-4 hover:text-white focus-visible:outline-white"
        >
          {collapsed ? (
            <PanelLeftOpen size={20} className="shrink-0" />
          ) : (
            <PanelLeftClose size={20} className="shrink-0" />
          )}
          <span className={collapsed ? "sr-only" : undefined}>
            {collapsed ? t("nav.expand") : t("nav.collapse")}
          </span>
        </button>
        <AccountMenu compact={collapsed} />
      </div>
    </aside>
  );
};

const MobileTabs = () => {
  const { t } = useLocale();
  return (
    <nav
      aria-label={t("nav.main")}
      className="bg-panel fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
        <NavLink
          key={key}
          to={to}
          end={to === "/"}
          className={({ isActive }) =>
            cn(
              "flex h-15 min-w-0 flex-auto flex-col items-center justify-center gap-0.5 px-0.5 text-[0.6875rem] font-medium focus-visible:-outline-offset-2",
              isActive ? "text-brand" : "text-ink-2",
            )
          }
        >
          <Icon size={21} />
          <span className="max-w-full truncate">{t(`nav.${key}`)}</span>
        </NavLink>
      ))}
    </nav>
  );
};

/** Sidebar on wide screens; top bar and bottom tabs on phones. */
const AppShell = ({ children }: { children: ReactNode }) => {
  const { t } = useLocale();
  return (
    <div className="flex min-h-dvh max-md:flex-col">
      <Sidebar />
      <header className="bg-side flex items-center justify-between px-3 py-1.5 md:hidden">
        <Brand />
        <div className="flex items-center gap-1">
          <LanguageSwitcher className="hover:bg-side-active text-white focus-visible:outline-white" />
          <AccountMenu compact />
        </div>
      </header>
      <div className="min-w-0 flex-1">
        <header className="bg-panel sticky top-0 z-20 hidden h-14 items-center justify-between border-b px-6 md:flex lg:px-8">
          <p className="text-ink-2">{t("app.tagline")}</p>
          <LanguageSwitcher className="hover:bg-sunk -mr-3" />
        </header>
        <main className="px-4 pt-6 pb-24 sm:px-6 md:pb-10 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
      <MobileTabs />
    </div>
  );
};

export default AppShell;
