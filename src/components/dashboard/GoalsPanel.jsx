import Link from "next/link";
import { ArrowRight, Plus, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/EmptyState";
import { GoalCard } from "@/components/goals/GoalCard";

export function GoalsPanel({ goals, completed, total, onAdd, onEdit }) {
  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-heading text-[15px] font-semibold text-foreground">My goals</h2>
          <p className="text-[11px] text-muted-foreground">
            {completed} completed of {total} · next milestones below
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={onAdd} className="h-8">
          <Plus className="mr-1 h-3.5 w-3.5" />
          New
        </Button>
      </div>
      <div className="p-3">
        {goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No active goals"
            description="Turn a career goal into milestones so progress stops being a feeling."
            action={
              <Button size="sm" onClick={onAdd}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Create a goal
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} onEdit={onEdit} compact />
            ))}
          </div>
        )}
        {goals.length > 0 && (
          <Link
            href="/goals"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
          >
            Open all goals <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </section>
  );
}
