import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SessionList } from "@/components/study/SessionList";
import { fmtDuration } from "@/lib/study";

export function TodayPanel({ sessions, onAdd, onEdit, onDelete }) {
  const total = sessions.reduce((t, s) => t + (Number(s.duration_minutes) || 0), 0);

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-heading text-[15px] font-semibold text-foreground">Today&apos;s timeline</h2>
          <p className="text-[11px] text-muted-foreground">
            {sessions.length} session{sessions.length === 1 ? "" : "s"} · <span className="num">{fmtDuration(total)}</span>
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={onAdd} className="h-8">
          <Plus className="mr-1 h-3.5 w-3.5" />
          Add
        </Button>
      </div>
      <div className="p-3">
        <SessionList
          sessions={sessions}
          onEdit={onEdit}
          onDelete={onDelete}
          emptyAction={
            <Button size="sm" onClick={onAdd}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Log your first session
            </Button>
          }
          emptyHint="Your day is still open. Log a session or start the focus timer in the bar above."
        />
        {sessions.length > 0 && (
          <Link
            href="/sessions"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
          >
            See the full log <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </section>
  );
}
