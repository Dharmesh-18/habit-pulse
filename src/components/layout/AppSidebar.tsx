// src/components/layout/AppSidebar.tsx
import React from "react";
import { NavLink } from "react-router-dom";
import { useQuery } from "convex/react";
import {
  LayoutDashboard,
  Trophy,
  UserCircle,
  Award,
  Store,
  Rocket,
  Gift,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { cn } from "../../lib/utils";

interface NavItemConfig {
  to: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  { to: "/", label: "Dashboard", mobileLabel: "Home", icon: LayoutDashboard },
  { to: "/challenges", label: "Challenges", mobileLabel: "Arena", icon: Rocket },
  { to: "/achievements", label: "Achievements", mobileLabel: "Awards", icon: Award },
  { to: "/shop", label: "Shop", mobileLabel: "Shop", icon: Store },
  { to: "/leaderboard", label: "Leaderboard", mobileLabel: "Ranks", icon: Trophy },
  { to: "/profile", label: "Profile", mobileLabel: "Profile", icon: UserCircle },
];

export const AppSidebar: React.FC = () => {
  const sessionToken =
    typeof window !== "undefined"
      ? localStorage.getItem("habit_token") || ""
      : "";

  const chestData = useQuery(
    api.chests.index.listMyChests,
    sessionToken ? { sessionToken } : "skip",
  );
  const unopenedChestCount = chestData?.unopened?.length ?? 0;

  return (
    <>
      {/* 1. Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 sticky top-22 self-start gap-2 p-3 rounded-2xl bg-neu-bg shadow-neu-flat">
        <span className="px-3 pt-1 pb-2 text-[10px] font-extrabold uppercase tracking-widest text-neu-muted">
          Menu
        </span>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isShopWithChests =
            item.to === "/shop" && unopenedChestCount > 0;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all",
                  isActive
                    ? "bg-neu-bg text-neu-accent shadow-neu-pressed-sm"
                    : "text-neu-muted hover:text-neu-dark hover:bg-black/[0.02]",
                )
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </div>

              {isShopWithChests && (
                <span
                  title={`${unopenedChestCount} Unopened Mystery Chest${unopenedChestCount > 1 ? "s" : ""}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-[11px] font-extrabold tabular-nums shrink-0 animate-pulse"
                >
                  <Gift className="w-3 h-3" />
                  <span>{unopenedChestCount}</span>
                </span>
              )}
            </NavLink>
          );
        })}
      </aside>

      {/* 2. Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-neu-bg/95 backdrop-blur-md border-t border-black/5 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="max-w-md mx-auto grid grid-cols-6 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isShopWithChests =
              item.to === "/shop" && unopenedChestCount > 0;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold transition-all",
                    isActive
                      ? "bg-neu-bg text-neu-accent shadow-neu-pressed-sm"
                      : "text-neu-muted active:text-neu-dark",
                  )
                }
              >
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {isShopWithChests && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-extrabold leading-none flex items-center justify-center shadow-sm ring-2 ring-neu-bg tabular-nums">
                      {unopenedChestCount}
                    </span>
                  )}
                </div>
                <span>{item.mobileLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
};