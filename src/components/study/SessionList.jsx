import { useState } from "react";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/EmptyState";
import { fmtDuration, formatKeyShort, timeLabel } from "@/lib/study";
import { Timer } from "lucide-react";

export function SessionList({ sessions, onEdit, onDelete, showDate = false, emptyAction, emptyHint }) {
  const [pending, setPending] = useState(null);

  if (!sessions.length) {
    return (
      <EmptyState
        icon={Timer}
        title="No sessions logged yet"
        description={emptyHint || "Add a session by hand, or start the focus timer and it logs itself when you finish."}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {sessions.map((s) => (
          <li key={s.id} className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-secondary/40">
            <div className="w-[86px] shrink-0">
              <p className="num text-xs font-semibold text-foreground">{timeLabel(s.start_time)}</p>
              <p className="num text-[11px] text-muted-foreground">{timeLabel(s.end_time)}</p>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                  {s.subject}
                </span>
                {showDate && (
                  <span className="text-[11px] font-medium text-muted-foreground">{formatKeyShort(s.date)}</span>
                )}
                <span className="rounded-md border border-border px-1.5 py-0.5 text-[11px] font-semibold text-foreground num">
                  {fmtDuration(s.duration_minutes)}
                </span>
                {s.source === "timer" && (
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">timer</span>
                )}
              </div>
              {s.topic && <p className="mt-1 text-sm font-medium text-foreground">{s.topic}</p>}
              {s.notes && <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{s.notes}</p>}
              {s.resource_url && (
                <a
                  href={s.resource_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  Resource
                </a>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground"
                onClick={() => onEdit(s)}
                aria-label="Edit session"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                onClick={() => setPending(s)}
                aria-label="Delete session"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <AlertDialog open={!!pending} onOpenChange={(v) => !v && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this session?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending
                ? `${pending.subject}${pending.topic ? ` · ${pending.topic}` : ""} on ${formatKeyShort(pending.date)} will be removed from your logs and your crew feed.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pending) onDelete(pending);
                setPending(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}