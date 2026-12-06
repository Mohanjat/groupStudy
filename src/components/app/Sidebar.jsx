"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, LayoutDashboard, MessagesSquare, Target, Timer, Trophy, User, Users } from "lucide-react";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/sessions", label: "Sessions", icon: Timer },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/feed", label: "Feed", icon: MessagesSquare },
  { to: "/groups", label: "Groups", icon: Users },
  { to: "/leaderboard", label: "Ranks", icon: Trophy },
  { to: "/analytics", label: "Stats", icon: BarChart3 },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/profile", label: "Profile", icon: User },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col border-r border-border bg-card md:flex">
      <Link
        href="/dashboard"
        className="flex h-14 shrink-0 items-center justify-center border-b border-border"
        aria-label="FocusCrew home"
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-[12px] font-bold text-primary-foreground">
          FC
        </span>
      </Link>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-1.5 py-2 no-scrollbar scroll-contain">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <Link
              key={item.to}
              href={item.to}
              className={cn(
                "relative flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[9px] font-semibold uppercase tracking-wide transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {active && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />}
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-border p-1">
        <ThemeToggle />
      </div>
    </aside>
  );
}
