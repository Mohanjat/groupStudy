"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { SessionDialog } from "@/components/study/SessionDialog";
import { SessionList } from "@/components/study/SessionList";
import { deleteSession, listSessions } from "@/lib/actions-client";
import { useAppData } from "@/lib/AppDataContext";
import {
  addDays,
  endOfMonthKey,
  fmtDuration,
  fmtHours,
  formatKeyLong,
  startOfMonthKey,
  todayKey,
  weekdayOfKey,
} from "@/lib/study";
import { cn } from "@/lib/utils";

const WEEK_HEADER = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarPage() {
  const { profile } = useAppData();
  const queryClient = useQueryClient();
  const today = todayKey(profile?.timezone || "Asia/Kolkata");
  const [monthStart, setMonthStart] = useState(startOfMonthKey(today));
  const [selected, setSelected] = useState(today);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const monthEnd = endOfMonthKey(monthStart);
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["calendar", monthStart],
    queryFn: () => listSessions({ data: { from: monthStart, to: monthEnd } }),
  });

  const byDate = useMemo(() => {
    const map = new Map();
    for (const s of sessions) map.set(s.date, (map.get(s.date) || 0) + (Number(s.duration_minutes) || 0));
    return map;
  }, [sessions]);

  const monthTotal = sessions.reduce((t, s) => t + (Number(s.duration_minutes) || 0), 0);
  const activeDays = byDate.size;
  const best = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  const target = Math.round((Number(profile?.daily_target_hours) || 4) * 60);

  const leading = weekdayOfKey(monthStart);
  const daysInMonth = Number(monthEnd.slice(8));
  const cells = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${monthStart.slice(0, 8)}${String(i + 1).padStart(2, "0")}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedSessions = sessions.filter((s) => s.date === selected);

  const remove = useMutation({
    mutationFn: (id) => deleteSession({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success("Session deleted");
    },
    onError: (e) => toast.error(e?.message || "Could not delete that session"),
  });

  const monthLabel = new Date(`${monthStart}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader
        title="Study calendar"
        subtitle="Every day you showed up, at a glance."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Log session
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-xl border border-border bg-card p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              onClick={() => setMonthStart(addDays(monthStart, -1).slice(0, 8) + "01")}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="font-heading text-sm font-semibold text-foreground">{monthLabel}</h2>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              onClick={() => setMonthStart(addDays(monthEnd, 1).slice(0, 8) + "01")}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEK_HEADER.map((d) => (
              <span key={d} className="pb-1 text-center text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                {d}
              </span>
            ))}
            {cells.map((key, i) => {
              if (!key) return <span key={`empty-${i}`} />;
              const minutes = byDate.get(key) || 0;
              const alpha = minutes ? Math.min(0.42, 0.08 + (minutes / Math.max(target, 60)) * 0.4) : 0;
              const isToday = key === today;
              const isSelected = key === selected;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(key)}
                  className={cn(
                    "calendar-day relative flex aspect-square flex-col items-center justify-center rounded-md border text-[11px] transition-colors",
                    isSelected ? "border-primary" : "border-border/60 hover:border-primary/40",
                  )}
                  style={{ backgroundColor: minutes ? `hsl(var(--primary) / ${alpha.toFixed(2)})` : undefined }}
                >
                  <span className={cn("num font-semibold", isToday ? "text-primary" : "text-foreground")}>
                    {Number(key.slice(8))}
                  </span>
                  {minutes > 0 && (
                    <span className="num text-[9px] leading-none text-muted-foreground">{fmtDuration(minutes)}</span>
                  )}
                  {isToday && <span className="absolute right-1 top-1 h-1 w-1 rounded-full bg-primary" />}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
            <span className="num">
              {fmtHours(monthTotal)} this month · {activeDays} active days
            </span>
            <span className="num">{best ? `best ${fmtDuration(best[1])} on ${best[0].slice(8)}` : "no sessions yet"}</span>
          </div>
        </section>

        <aside className="space-y-3">
          <section className="rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <h2 className="font-heading text-sm font-semibold text-foreground">{formatKeyLong(selected)}</h2>
              <p className="text-[11px] text-muted-foreground">
                {selectedSessions.length} session{selectedSessions.length === 1 ? "" : "s"} ·{" "}
                <span className="num">
                  {fmtDuration(selectedSessions.reduce((t, s) => t + (Number(s.duration_minutes) || 0), 0))}
                </span>
              </p>
            </div>
            <div className="p-3">
              {isLoading ? (
                <div className="h-24 animate-pulse rounded-md bg-secondary/60" />
              ) : (
                <SessionList
                  sessions={selectedSessions}
                  onEdit={(s) => {
                    setEditing(s);
                    setDialogOpen(true);
                  }}
                  onDelete={(s) => remove.mutate(s.id)}
                  emptyAction={
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditing(null);
                        setDialogOpen(true);
                      }}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" /> Add for this day
                    </Button>
                  }
                  emptyHint="Nothing logged on this day."
                />
              )}
            </div>
          </section>
        </aside>
      </div>

      <SessionDialog open={dialogOpen} onOpenChange={setDialogOpen} session={editing} defaultDate={selected} />
    </div>
    </PullToRefresh>
  );
}
