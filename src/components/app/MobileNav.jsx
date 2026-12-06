"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, MessagesSquare, MoreHorizontal, Pause, Play, Timer, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { NAV_ITEMS } from "@/components/app/Sidebar";
import { useTimer } from "@/lib/TimerContext";
import { formatElapsed } from "@/lib/TimerContext";
import { cn } from "@/lib/utils";

const PRIMARY = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/sessions", label: "Sessions", icon: Timer },
  { to: "/feed", label: "Feed", icon: MessagesSquare },
  { to: "/groups", label: "Crews", icon: Users },
];

// The last page visited inside each tab, so switching back restores it.
const lastPathByTab = {};

function tabRootFor(pathname) {
  return PRIMARY.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))?.to || "";
}

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, elapsedMs, openStart, pause, resume } = useTimer();
  const [moreOpen, setMoreOpen] = useState(false);
  const activeTab = tabRootFor(pathname);

  useEffect(() => {
    if (activeTab) lastPathByTab[activeTab] = pathname;
  }, [pathname, activeTab]);

  const go = (to) => {
    // Tapping the tab you are already in returns to that tab's root; switching
    // tabs restores the page you last had open there.
    if (activeTab === to) {
      router.push(to);
      return;
    }
    router.push(lastPathByTab[to] || to);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <nav className="relative mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        {PRIMARY.slice(0, 2).map((item) => (
          <MobileLink key={item.to} item={item} active={activeTab === item.to} onSelect={go} />
        ))}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={session ? (session.running ? pause : resume) : openStart}
            aria-label={session ? (session.running ? "Pause focus timer" : "Resume focus timer") : "Start focus timer"}
            className="-mt-6 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20"
          >
            {session ? (
              <><span className="num text-[10px] font-bold">{formatElapsed(elapsedMs).slice(3)}</span>{session.running ? <Pause className="h-3 w-3"/> : <Play className="h-3 w-3"/>}</>
            ) : (
              <Timer className="h-5 w-5" />
            )}
          </button>
        </div>

        {PRIMARY.slice(2).map((item) => (
          <MobileLink key={item.to} item={item} active={activeTab === item.to} onSelect={go} />
        ))}

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex flex-col items-center gap-1 py-2 text-[10px] font-medium",
                NAV_ITEMS.some((n) => n.to === pathname && !PRIMARY.some((p) => p.to === n.to))
                  ? "text-primary"
                  : "text-muted-foreground",
              )}
            >
              <MoreHorizontal className="h-5 w-5" />
              More
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-xl pb-8">
            <p className="mb-3 font-heading text-sm font-semibold text-foreground">Everything else</p>
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.filter((n) => !PRIMARY.some((p) => p.to === n.to)).map((item) => (
                <Link
                  key={item.to}
                href={item.to}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-3 text-sm font-medium text-foreground"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  {item.label}
                </Link>
              ))}
              <Link
                href="/notifications"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-3 text-sm font-medium text-foreground"
              >
                <span className="h-4 w-4" />
                Notifications
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}

function MobileLink({ item, active, onSelect }) {
  return (
    <Link
      href={item.to}
      aria-current={active ? "page" : undefined}
      onClick={(event) => {
        event.preventDefault();
        onSelect(item.to);
      }}
      className={cn(
        "flex flex-col items-center gap-1 py-2 text-[10px] font-medium",
        active ? "text-primary" : "text-muted-foreground",
      )}
    >
      <item.icon className="h-5 w-5" />
      {item.label}
    </Link>
  );
}
