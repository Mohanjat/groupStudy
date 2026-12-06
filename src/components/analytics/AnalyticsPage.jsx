"use client";
import { lazy, Suspense, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, CalendarRange, Clock, Flame, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { PullToRefresh } from "@/components/app/PullToRefresh";

// Charts load on demand so recharts stays out of the initial analytics bundle.
const DailyBarChart = lazy(() =>
  import("@/components/analytics/DailyBarChart").then((module) => ({ default: module.DailyBarChart })),
);
const TrendLineChart = lazy(() =>
  import("@/components/analytics/TrendLineChart").then((module) => ({ default: module.TrendLineChart })),
);
const SubjectDonut = lazy(() =>
  import("@/components/analytics/SubjectDonut").then((module) => ({ default: module.SubjectDonut })),
);
const ConsistencyHeatmap = lazy(() =>
  import("@/components/analytics/ConsistencyHeatmap").then((module) => ({ default: module.ConsistencyHeatmap })),
);
import { useAppData } from "@/lib/AppDataContext";
import { getAnalytics } from "@/lib/analytics-client";
import {
  addDays,
  endOfMonthKey,
  endOfWeekKey,
  fmtDuration,
  fmtHours,
  formatKeyNumeric,
  startOfMonthKey,
  startOfWeekKey,
  todayKey,
} from "@/lib/study";
import { cn } from "@/lib/utils";

const RANGES = [
  { id: "this_week", label: "This week" },
  { id: "last_week", label: "Last week" },
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
  { id: "custom", label: "Custom" },
];

function rangeFor(id, today) {
  if (id === "this_week") return { from: startOfWeekKey(today), to: endOfWeekKey(today), label: "This week" };
  if (id === "last_week") {
    const from = addDays(startOfWeekKey(today), -7);
    return { from, to: endOfWeekKey(from), label: "Last week" };
  }
  if (id === "this_month") return { from: startOfMonthKey(today), to: endOfMonthKey(today), label: "This month" };
  if (id === "last_month") {
    const from = startOfMonthKey(addDays(startOfMonthKey(today), -1));
    return { from, to: endOfMonthKey(from), label: "Last month" };
  }
  return null;
}

export function AnalyticsPage() {
  const { profile } = useAppData();
  const queryClient = useQueryClient();
  const today = todayKey(profile?.timezone || "Asia/Kolkata");
  const [rangeId, setRangeId] = useState("this_week");
  const [customFrom, setCustomFrom] = useState(addDays(today, -13));
  const [customTo, setCustomTo] = useState(today);

  const range = useMemo(() => {
    if (rangeId === "custom") return { from: customFrom, to: customTo, label: "Custom range" };
    return rangeFor(rangeId, today);
  }, [rangeId, today, customFrom, customTo]);

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", range?.from, range?.to],
    queryFn: () => getAnalytics({ data: { from: range.from, to: range.to, label: range.label } }),
    enabled: !!range?.from && !!range?.to,
  });

  const delta = data?.previous?.minutes
    ? Math.round(((data.totals.minutes - data.previous.minutes) / data.previous.minutes) * 100)
    : null;

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader title="Analytics" subtitle="What the hours actually added up to." />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {RANGES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRangeId(r.id)}
            className={cn(
              "chip rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              rangeId === r.id
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {rangeId === "custom" && (
        <div className="mb-4 flex flex-wrap items-end gap-2 rounded-lg border border-border bg-card p-3">
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="from">
              From
            </label>
            <Input id="from" type="date" value={customFrom} max={customTo} onChange={(e) => setCustomFrom(e.target.value)} className="h-9" />
          </div>
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="to">
              To
            </label>
            <Input id="to" type="date" value={customTo} min={customFrom} max={today} onChange={(e) => setCustomTo(e.target.value)} className="h-9" />
          </div>
          <Button variant="outline" className="h-9" onClick={() => setRangeId("this_week")}>
            Reset
          </Button>
        </div>
      )}

      {isLoading || !data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-card" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-card px-3.5 py-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3 w-3" /> Total
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground num">{fmtHours(data.totals.minutes)}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px]">
                {delta === null ? (
                  <span className="text-muted-foreground">no prior data</span>
                ) : (
                  <span className={delta >= 0 ? "font-semibold text-success" : "font-semibold text-destructive"}>
                    {delta >= 0 ? <ArrowUpRight className="mr-0.5 inline h-3 w-3" /> : <ArrowDownRight className="mr-0.5 inline h-3 w-3" />}
                    {Math.abs(delta)}%
                  </span>
                )}
                <span className="text-muted-foreground">vs {fmtHours(data.previous.minutes)} before</span>
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card px-3.5 py-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <CalendarRange className="h-3 w-3" /> Sessions
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground num">{data.totals.sessions}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {data.totals.active_days} active of {data.range.days} days
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card px-3.5 py-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Target className="h-3 w-3" /> Avg / day
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground num">
                {fmtDuration(data.totals.avg_per_day)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                target {fmtDuration(data.target)} · {data.totals.completion_rate}% hit
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card px-3.5 py-3">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Flame className="h-3 w-3" /> Streak
              </p>
              <p className="mt-1 font-heading text-2xl font-bold text-foreground num">{data.totals.streak}d</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                best day {data.totals.best_day.minutes ? formatKeyNumeric(data.totals.best_day.key) : "—"}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <section className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-sm font-semibold text-foreground">Daily study hours</h2>
                <span className="text-[11px] text-muted-foreground">{data.range.label}</span>
              </div>
              <div className="mt-3">
                <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-secondary/60" />}>
                  <DailyBarChart daily={data.daily} />
                </Suspense>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-heading text-sm font-semibold text-foreground">Subject distribution</h2>
              <div className="mt-2">
                <Suspense fallback={<div className="h-52 animate-pulse rounded-lg bg-secondary/60" />}>
                  <SubjectDonut subjects={data.subjects} />
                </Suspense>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
              <h2 className="font-heading text-sm font-semibold text-foreground">Weekly trend</h2>
              <div className="mt-3">
                <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-secondary/60" />}>
                  <TrendLineChart weekly={data.weekly} />
                </Suspense>
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-heading text-sm font-semibold text-foreground">Consistency</h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Every day you logged something.</p>
              <div className="mt-3">
                <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-secondary/60" />}>
                  <ConsistencyHeatmap daily={data.daily} target={data.target} />
                </Suspense>
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-foreground">
              <Trophy className="h-4 w-4 text-warning" />
              Goal completion
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "All goals", value: data.goals.total },
                { label: "Completed", value: data.goals.completed },
                { label: "In progress", value: data.goals.in_progress },
                { label: "Not started", value: data.goals.not_started },
              ].map((g) => (
                <div key={g.label}>
                  <p className="num font-heading text-lg font-bold text-foreground">{g.value}</p>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{g.label}</p>
                </div>
              ))}
            </div>
            {data.goals.total > 0 && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-success"
                  style={{ width: `${Math.round((data.goals.completed / data.goals.total) * 100)}%` }}
                />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}
