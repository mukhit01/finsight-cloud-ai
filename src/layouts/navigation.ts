import {
  ArrowLeftRight,
  ChartColumn,
  LayoutDashboard,
  Target,
  Wallet,
} from "lucide-react";

/** Names are in src/locales, under "nav". */
export const NAV_ITEMS = [
  { to: "/", key: "dashboard", icon: LayoutDashboard },
  { to: "/transactions", key: "transactions", icon: ArrowLeftRight },
  { to: "/budget", key: "budget", icon: Wallet },
  { to: "/goals", key: "goals", icon: Target },
  { to: "/analytics", key: "analytics", icon: ChartColumn },
] as const;
