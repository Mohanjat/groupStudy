"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { ArrivalBanner, DashboardSkeleton } from "@/components/dashboard/ArrivalBanner";
import { TodayPanel } from "@/components/dashboard/TodayPanel";
import { GoalsPanel } from "@/components/dashboard/GoalsPanel";
import { CrewPanel } from "@/components/dashboard/CrewPanel";
import { CheckInCard } from "@/components/dashboard/CheckInCard";
import { SessionDialog } from "@/components/study/SessionDialog";
import { GoalDialog } from "@/components/goals/GoalDialog";
import { deleteSession } from "@/lib/actions-client";
import { getDashboard } from "@/lib/analytics-client";
import { useTimer } from "@/lib/TimerContext";
import { currentHour, todayKey } from "@/lib/study";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "today", label: "Today" },
  { id: "goals", label: "Goals" },
  { id: "crew", label: "Crew" },
];

export function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { openStart } = useTimer();
  const [tab, setTab] = useState("today");
  const [sessionOpen, setSessionOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

  const { data, isLoading, isFetching, isError, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => getDashboard(),
    staleTime: 15000,
  });

  useEffect(() => {
    if (!isFetching && data?.profile && data.profile.onboarding_complete === false) {
      router.push("/onboarding");
    }
  }, [data?.profile, isFetching, router]);

  const remove = useMutation({
    mutationFn: (id) => deleteSession({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success("Session deleted");
    },
    onError: (e) => toast.error(e?.message || "Could not delete that session"),
  });

  if (isLoading || (isFetching && !data)) return <DashboardSkeleton />;
  if (isError) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        Could not load your dashboard. {error?.message}
      </div>
    );
  }
  if (!data) {
    return (
      <div role="alert" className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        Could not load your dashboard data. Please try again.
        <Button variant="outline" className="ml-3" onClick={() => void queryClient.invalidateQueries({ queryKey: ["dashboard"] })}>Retry</Button>
      </div>
    );
  }

  const hour = currentHour(data.profile?.timezone);

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div className="space-y-4">
      <ArrivalBanner
        name={data.profile?.full_name}
        email={data.profile?.email}
        avatarUrl={data.profile?.avatar_url}
        today={data.today}
        hour={hour}
        todayMinutes={data.todayMinutes}
        targetMinutes={data.targetMinutes}
        streak={data.streak}
        achievements={data.achievements}
        onStartTimer={openStart}
        onLogSession={() => {
          setEditing(null);
          setSessionOpen(true);
        }}
        onAddGoal={() => {
          setEditingGoal(null);
          setGoalOpen(true);
        }}
      />

      <div className="flex gap-1 rounded-lg border border-border bg-card p-1 lg:hidden">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              tab === t.id ? "bg-primary/10 text-primary" : "text-muted-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className={cn(tab !== "today" && "hidden lg:block")}>
            <TodayPanel
              sessions={data.todaySessions}
              onAdd={() => {
                setEditing(null);
                setSessionOpen(true);
              }}
              onEdit={(s) => {
                setEditing(s);
                setSessionOpen(true);
              }}
              onDelete={(s) => remove.mutate(s.id)}
            />
          </div>
          <div className={cn(tab !== "goals" && "hidden lg:block")}>
            <GoalsPanel
              goals={data.goals}
              completed={data.goalsCompleted}
              total={data.goalsTotal}
              onAdd={() => {
                setEditingGoal(null);
                setGoalOpen(true);
              }}
              onEdit={(g) => {
                setEditingGoal(g);
                setGoalOpen(true);
              }}
            />
          </div>
        </div>

        <div className={cn("space-y-4", tab !== "crew" && "hidden lg:block")}>
          <CrewPanel feed={data.feed} leaderboard={data.leaderboard} groupSummary={data.groupSummary} />
          <CheckInCard date={data.today} checkin={data.checkin} />
        </div>
      </div>

      <SessionDialog
        open={sessionOpen}
        onOpenChange={setSessionOpen}
        session={editing}
        defaultDate={data.today || todayKey()}
      />
      <GoalDialog open={goalOpen} onOpenChange={setGoalOpen} goal={editingGoal} />
    </div>
    </PullToRefresh>
  );
}
