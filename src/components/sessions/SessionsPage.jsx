"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { SessionDialog } from "@/components/study/SessionDialog";
import { SessionList } from "@/components/study/SessionList";
import { deleteSession, listSessions } from "@/lib/actions-client";
import { useAppData } from "@/lib/AppDataContext";
import { useTimer } from "@/lib/TimerContext";
import {
  addDays,
  endOfWeekKey,
  fmtDuration,
  formatKeyLong,
  formatKeyShort,
  startOfWeekKey,
  todayKey,
  weekdayOfKey,
} from "@/lib/study";
import { cn } from "@/lib/utils";

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SessionsPage() {
  const { profile } = useAppData();
  const { openStart } = useTimer();
  const queryClient = useQueryClient();
  const today = todayKey(profile?.timezone || "Asia/Kolkata");
  const [selected, setSelected] = useState(today);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const weekStart = startOfWeekKey(selected);
  const weekEnd = endOfWeekKey(selected);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions", weekStart, weekEnd],
    queryFn: () => listSessions({ data: { from: weekStart, to: weekEnd } }),
  });

  const daySessions = useMemo(() => sessions.filter((s) => s.date === selected), [sessions, selected]);
  const weekTotal = sessions.reduce((t, s) => t + (Number(s.duration_minutes) || 0), 0);
  const dayTotal = daySessions.reduce((t, s) => t + (Number(s.duration_minutes) || 0), 0);

  const remove = useMutation({
    mutationFn: (id) => deleteSession({ data: { id } }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["sessions", weekStart, weekEnd] });
      const previous = queryClient.getQueryData(["sessions", weekStart, weekEnd]);
      queryClient.setQueryData(["sessions", weekStart, weekEnd], (old) =>
        Array.isArray(old) ? old.filter((item) => item.id !== id) : old,
      );
      return { previous };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["sessions", weekStart, weekEnd], ctx.previous);
      toast.error(e?.message || "Could not delete that session");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success("Session deleted");
    },
  });

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader
        title="Study sessions"
        subtitle="Every hour you actually put in, in order."
        actions={
          <>
            <Button variant="outline" onClick={openStart}>
              <Timer className="mr-1.5 h-3.5 w-3.5" />
              Focus timer
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Log session
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setSelected(addDays(selected, -1))}
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Input
                type="date"
                value={selected}
                max={today}
                onChange={(e) => e.target.value && setSelected(e.target.value)}
                className="h-8 w-[140px] text-xs"
              />
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setSelected(addDays(selected, 1))}
                aria-label="Next day"
                disabled={selected >= today}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              {selected !== today && (
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setSelected(today)}>
                  Today
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatKeyLong(selected)} · <span className="num font-semibold text-foreground">{fmtDuration(dayTotal)}</span>
            </p>
          </div>

          <div className="p-3">
            {isLoading ? (
              <div className="h-40 animate-pulse rounded-lg bg-secondary/60" />
            ) : (
              <SessionList
                sessions={daySessions}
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
                    <Plus className="mr-1 h-3.5 w-3.5" /> Log a session
                  </Button>
                }
                emptyHint={
                  selected === today
                    ? "Nothing logged today yet. The focus timer above logs itself when you finish."
                    : "No sessions on this day. You can still add one from memory."
                }
              />
            )}
          </div>
        </section>

        <aside className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-heading text-sm font-semibold text-foreground">This week</h2>
              <span className="num text-sm font-bold text-foreground">{fmtDuration(weekTotal)}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {formatKeyShort(weekStart)} – {formatKeyShort(weekEnd)}
            </p>
            <div className="mt-3 space-y-1">
              {days.map((day) => {
                const minutes = sessions
                  .filter((s) => s.date === day)
                  .reduce((t, s) => t + (Number(s.duration_minutes) || 0), 0);
                const pct = Math.min(100, (minutes / 240) * 100);
                const active = day === selected;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelected(day)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                      active ? "bg-primary/10" : "hover:bg-secondary/60",
                    )}
                  >
                    <span
                      className={cn(
                        "w-8 text-[11px] font-semibold",
                        active ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {DAY_SHORT[weekdayOfKey(day)]}
                    </span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="num w-12 text-right text-[11px] font-medium text-foreground">
                      {minutes ? fmtDuration(minutes) : "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="font-heading text-sm font-semibold text-foreground">Session count</h2>
            <p className="mt-1 font-heading text-2xl font-bold text-foreground num">{sessions.length}</p>
            <p className="text-[11px] text-muted-foreground">this week, across all subjects</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {[...new Set(sessions.map((s) => s.subject))].slice(0, 8).map((subject) => (
                <span
                  key={subject}
                  className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {subject}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <SessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        session={editing}
        defaultDate={selected}
      />
    </div>
    </PullToRefresh>
  );
}
