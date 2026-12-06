import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Check, MoreHorizontal, Pencil, Plus, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { addMilestone, deleteGoal, toggleMilestone } from "@/lib/actions-client";
import { formatKeyShort } from "@/lib/study";

const PRIORITY_STYLE = {
  high: "border-destructive/30 bg-destructive/10 text-destructive",
  medium: "border-warning/30 bg-warning/10 text-warning",
  low: "border-border bg-secondary text-muted-foreground",
};

const STATUS_LABEL = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

// The same progress math the server applies, so an optimistic toggle looks final.
function withToggledMilestone(goal, milestoneId) {
  const milestones = (goal.milestones || []).map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m));
  const done = milestones.filter((m) => m.done).length;
  const progress = milestones.length ? Math.round((done / milestones.length) * 100) : goal.progress || 0;
  const status = progress >= 100 && milestones.length ? "completed" : progress > 0 ? "in_progress" : "not_started";
  return { ...goal, milestones, progress, status };
}

export function GoalCard({ goal, onEdit, compact = false }) {
  const queryClient = useQueryClient();
  const [milestone, setMilestone] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const toggle = useMutation({
    mutationFn: (milestone_id) => toggleMilestone({ data: { goal_id: goal.id, milestone_id } }),
    onMutate: async (milestone_id) => {
      await queryClient.cancelQueries({ queryKey: ["goals"] });
      const previous = queryClient.getQueriesData({ queryKey: ["goals"] });
      queryClient.setQueriesData({ queryKey: ["goals"] }, (old) =>
        Array.isArray(old)
          ? old.map((item) => (item.id === goal.id ? withToggledMilestone(item, milestone_id) : item))
          : old,
      );
      return { previous };
    },
    onError: (e, _milestoneId, ctx) => {
      ctx?.previous?.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(e?.message || "Could not update that milestone");
    },
    onSettled: () => queryClient.invalidateQueries(),
  });

  const add = useMutation({
    mutationFn: (title) => addMilestone({ data: { goal_id: goal.id, title } }),
    onSuccess: async () => {
      setMilestone("");
      setShowAdd(false);
      await queryClient.invalidateQueries();
      toast.success("Milestone added");
    },
    onError: (e) => toast.error(e?.message || "Could not add that milestone"),
  });

  const remove = useMutation({
    mutationFn: () => deleteGoal({ data: { id: goal.id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success("Goal removed");
    },
    onError: (e) => toast.error(e?.message || "Could not remove that goal"),
  });

  const milestones = goal.milestones || [];
  const next = milestones.find((m) => !m.done);
  const overdue = goal.target_date && goal.status !== "completed" && goal.target_date < new Date().toISOString().slice(0, 10);

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {goal.category && (
              <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {goal.category}
              </span>
            )}
            <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold capitalize ${PRIORITY_STYLE[goal.priority] || PRIORITY_STYLE.medium}`}>
              {goal.priority}
            </span>
            {goal.share_with_group && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                <Share2 className="h-3 w-3" /> shared
              </span>
            )}
          </div>
          <h3 className="mt-1.5 truncate font-heading text-sm font-semibold text-foreground">{goal.title}</h3>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-muted-foreground">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(goal)}>
              <Pencil className="mr-2 h-3.5 w-3.5" /> Edit goal
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => remove.mutate()}>
              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete goal
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
          <span>{STATUS_LABEL[goal.status] || goal.status}</span>
          <span className="num text-foreground">{Math.round(goal.progress || 0)}%</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ${
              goal.status === "completed" ? "bg-success" : "bg-primary"
            }`}
            style={{ width: `${Math.min(100, Math.max(0, goal.progress || 0))}%` }}
          />
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
        {goal.target_date && (
          <span className={`inline-flex items-center gap-1 ${overdue ? "font-semibold text-destructive" : ""}`}>
            <CalendarClock className="h-3 w-3" />
            {overdue ? "Overdue · " : "Due "}
            {formatKeyShort(goal.target_date)}
          </span>
        )}
        {milestones.length > 0 && (
          <span className="num">
            {milestones.filter((m) => m.done).length}/{milestones.length} milestones
          </span>
        )}
        {goal.daily_target_minutes > 0 && <span className="num">{goal.daily_target_minutes}m / day</span>}
      </div>

      {!compact && (
        <div className="mt-3 space-y-1 border-t border-border pt-2.5">
          {milestones.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => toggle.mutate(m.id)}
              className="milestone-row flex w-full items-start gap-2 rounded-md px-1 py-1 text-left transition-colors hover:bg-secondary/60"
            >
              <span
                className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${
                  m.done ? "border-success bg-success text-success-foreground" : "border-border bg-background"
                }`}
              >
                {m.done && <Check className="h-2.5 w-2.5" />}
              </span>
              <span className={`text-xs leading-relaxed ${m.done ? "text-muted-foreground line-through" : "text-foreground"}`}>
                {m.title}
              </span>
            </button>
          ))}

          {showAdd ? (
            <form
              className="flex gap-1.5 pt-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (milestone.trim()) add.mutate(milestone.trim());
              }}
            >
              <Input
                autoFocus
                value={milestone}
                onChange={(e) => setMilestone(e.target.value)}
                placeholder="Next milestone"
                className="h-8 text-xs"
                maxLength={140}
              />
              <Button type="submit" size="sm" className="h-8 px-2" disabled={add.isPending}>
                Add
              </Button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
            >
              <Plus className="h-3 w-3" /> Add milestone
            </button>
          )}
        </div>
      )}

      {compact && next && (
        <p className="mt-2 truncate border-t border-border pt-2 text-[11px] text-muted-foreground">
          Next: <span className="font-medium text-foreground">{next.title}</span>
        </p>
      )}

      {goal.status === "completed" && (
        <Badge variant="outline" className="mt-2 border-success/30 bg-success/10 text-success">
          Goal complete
        </Badge>
      )}
    </div>
  );
}
