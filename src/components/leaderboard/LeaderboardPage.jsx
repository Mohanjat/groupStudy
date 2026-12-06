"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Crown, Flame, Trophy, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppData } from "@/lib/AppDataContext";
import { getLeaderboard } from "@/lib/groups-client";
import { fmtDuration, fmtHours, initialsOf } from "@/lib/study";
import { cn } from "@/lib/utils";

const PERIODS = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "streak", label: "Streak" },
  { id: "goals", label: "Goals done" },
];

function metricLabel(row, period) {
  if (period === "streak") return `${row.streak}d`;
  if (period === "goals") return `${row.goals_done}`;
  return period === "month" ? fmtHours(row.month) : fmtHours(row.week);
}

export function LeaderboardPage() {
  const { groups } = useAppData();
  const [groupId, setGroupId] = useState("");
  const [period, setPeriod] = useState("week");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!groupId && groups.length) setGroupId(groups[0].id);
  }, [groups, groupId]);

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", groupId, period],
    queryFn: () => getLeaderboard({ data: { group_id: groupId, period } }),
    enabled: !!groupId,
  });

  if (!groups.length) {
    return (
      <div>
        <PageHeader title="Leaderboard" subtitle="Healthy competition inside your crew." />
        <EmptyState
          icon={Trophy}
          title="No crew, no ranking"
          description="Leaderboards live inside crews. Create one and invite the people you study with."
          action={
            <Button asChild>
              <Link href="/groups">Create or join a crew</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const rows = data?.rows || [];

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader
        title="Leaderboard"
        subtitle="Ranked by effort, not by talent. Optional, and always inside your crew."
        actions={
          groups.length > 1 && (
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1 no-scrollbar">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={cn(
              "flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              period === p.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
      ) : (
        <div className="rounded-xl border border-border bg-card">
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const weeklyTarget = row.target_minutes * 7;
              const pct = weeklyTarget ? Math.min(100, (row.week / weeklyTarget) * 100) : 0;
              return (
                <li
                  key={row.email}
                  className={cn("flex items-center gap-3 px-4 py-3", row.isMe && "bg-primary/5")}
                >
                  <span
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                      row.rank === 1
                        ? "bg-warning/15 text-warning"
                        : row.rank === 2 || row.rank === 3
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground",
                    )}
                  >
                    {row.rank === 1 ? <Crown className="h-3.5 w-3.5" /> : row.rank}
                  </span>
                  <Link href={`/groups/${groupId}/members/${encodeURIComponent(row.email)}`} aria-label={`View ${row.name}'s profile`} className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-[10px] font-bold text-foreground hover:ring-2 hover:ring-primary">
                    {row.avatar_url ? <img src={row.avatar_url} alt="" className="h-full w-full object-cover" /> : initialsOf(row.name, row.email)}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Link href={`/groups/${groupId}/members/${encodeURIComponent(row.email)}`} className="truncate text-xs font-semibold text-foreground hover:text-primary">{row.isMe ? "You" : row.name}</Link>
                      {row.streak >= 7 && <Flame className="h-3 w-3 text-warning" />}
                      {row.total >= 600 && (
                        <span className="rounded bg-success/10 px-1 text-[9px] font-bold text-success">10h</span>
                      )}
                      {row.total >= 3000 && (
                        <span className="rounded bg-primary/10 px-1 text-[9px] font-bold text-primary">50h</span>
                      )}
                      {row.goals_done > 0 && (
                        <span className="rounded bg-secondary px-1 text-[9px] font-bold text-muted-foreground">
                          {row.goals_done} goal{row.goals_done === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="text-[10px] text-muted-foreground num">{Math.round(pct)}% of weekly target</span>
                    </div>
                  </div>
                  <span className="num shrink-0 font-heading text-sm font-bold text-foreground">
                    {metricLabel(row, period)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {[
          { title: "First 10 hours", detail: "Log 10 hours total" },
          { title: "7-day streak", detail: "Study seven days in a row" },
          { title: "50-hour club", detail: "Log 50 hours total" },
        ].map((badge) => (
          <div key={badge.title} className="rounded-lg border border-border bg-card px-3.5 py-3">
            <p className="text-xs font-semibold text-foreground">{badge.title}</p>
            <p className="text-[11px] text-muted-foreground">{badge.detail}</p>
          </div>
        ))}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Users className="h-3 w-3" />
        Ranking is a nudge, not a verdict. A quiet week happens to everyone.
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground num">
        Weekly target uses each member&apos;s own daily target × 7. Total logged: {rows.length ? fmtDuration(rows.reduce((t, r) => t + r.week, 0)) : "0m"} this week.
      </p>
    </div>
    </PullToRefresh>
  );
}
