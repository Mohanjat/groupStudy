"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalDialog } from "@/components/goals/GoalDialog";
import { listGoals } from "@/lib/actions-client";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "all", label: "All" },
];

export function GoalsPage() {
  const [filter, setFilter] = useState("active");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: goals = [], isLoading } = useQuery({ queryKey: ["goals"], queryFn: () => listGoals() });

  const active = goals.filter((g) => g.status !== "completed");
  const completed = goals.filter((g) => g.status === "completed");
  const visible = filter === "active" ? active : filter === "completed" ? completed : goals;
  const avg = goals.length ? Math.round(goals.reduce((t, g) => t + (g.progress || 0), 0) / goals.length) : 0;

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader
        title="Goals & roadmaps"
        subtitle="Different careers, same discipline. Break the big thing into milestones."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            New goal
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Active", value: active.length },
          { label: "Completed", value: completed.length },
          { label: "Avg progress", value: `${avg}%` },
          { label: "Milestones done", value: goals.reduce((t, g) => t + (g.milestones || []).filter((m) => m.done).length, 0) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-card px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{stat.label}</p>
            <p className="mt-1 font-heading text-xl font-bold text-foreground num">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex gap-1 rounded-lg border border-border bg-card p-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              filter === f.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-48 animate-pulse rounded-lg bg-card" />
          <div className="h-48 animate-pulse rounded-lg bg-card" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Target}
          title={filter === "completed" ? "No completed goals yet" : "No goals here yet"}
          description="A goal with milestones turns 'study more' into a list you can actually finish."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-1 h-3.5 w-3.5" /> Create your first goal
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={(g) => {
                setEditing(g);
                setDialogOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <GoalDialog open={dialogOpen} onOpenChange={setDialogOpen} goal={editing} />
    </div>
    </PullToRefresh>
  );
}
