"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu } from "lucide-react";
import { useAppData } from "@/lib/AppDataContext";
import { initialsOf } from "@/lib/study";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { BackButton, isRootRoute } from "@/components/app/BackButton";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { NAV_ITEMS } from "@/components/app/Sidebar";
import { cn } from "@/lib/utils";

const TITLES = {
  "/dashboard": "Dashboard",
  "/sessions": "Study sessions",
  "/goals": "Goals & roadmaps",
  "/feed": "Crew feed",
  "/groups": "Crews",
  "/leaderboard": "Leaderboard",
  "/analytics": "Analytics",
  "/calendar": "Study calendar",
  "/notifications": "Notifications",
  "/profile": "Profile & settings",
};

export function Topbar() {
  const pathname = usePathname();
  const { profile, user, unread } = useAppData();
  const title = TITLES[pathname] || (pathname.startsWith("/groups/") ? "Crew" : "FocusCrew");
  const initials = initialsOf(profile?.full_name, user?.email);
  const isRoot = isRootRoute(pathname);

  return (
    <header
      className="sticky top-0 z-20 flex min-h-[3.5rem] items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {!isRoot && <BackButton />}
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              className={cn(
                "grid h-9 w-9 place-items-center rounded-md border border-border text-muted-foreground md:hidden",
                !isRoot && "hidden",
              )}
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <div className="flex items-center gap-2 border-b border-border px-4 py-4">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground">
                FC
              </span>
              <span className="font-heading text-sm font-bold">FocusCrew</span>
            </div>
            <nav className="space-y-0.5 p-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  href={item.to}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium",
                    pathname === item.to ? "bg-primary/10 text-primary" : "text-muted-foreground",
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
              <Link
                href="/notifications"
                className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground"
              >
                <Bell className="h-4 w-4" />
                Notifications
              </Link>
            </nav>
            <div className="border-t border-border p-2">
              <ThemeToggle withLabel />
            </div>
          </SheetContent>
        </Sheet>

        <Link href="/dashboard" className={cn("items-center gap-2 md:hidden", isRoot ? "flex" : "hidden")}>
          <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
            FC
          </span>
        </Link>
        <h2 className="truncate font-heading text-sm font-semibold text-foreground">{title}</h2>
      </div>

      <div className="flex items-center gap-1.5">
        <Link
          href="/notifications"
          className="relative grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Notifications"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
        <Link
          href="/profile"
          className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border border-border bg-secondary text-[11px] font-bold text-foreground"
          aria-label="Profile"
        >
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            initials
          )}
        </Link>
      </div>
    </header>
  );
}
