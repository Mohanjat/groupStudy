"use client";

import { Check, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatElapsed, useTimer } from "@/lib/TimerContext";

export function FocusTimerControls({ inline = false }) {
  const { session, elapsedMs, pause, resume, finish, saving } = useTimer();
  if (!session) return null;

  const targetMs = Math.max(1, Number(session.targetMinutes) || 60) * 60_000;
  const progress = Math.min(100, (elapsedMs / targetMs) * 100);

  return (
    <section
      aria-label="Focus timer controls"
      className={inline
        ? "flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5 sm:max-w-[360px]"
        : "fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur-md md:inset-x-auto md:bottom-4 md:right-4 md:mx-0"}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${session.running ? "animate-pulse bg-success" : "bg-warning"}`} />
          <p className="truncate text-xs font-semibold text-foreground">{session.subject}{session.topic ? ` · ${session.topic}` : ""}</p>
          <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">{session.running ? "Studying" : "Paused"}</span>
        </div>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className={`num font-mono font-bold tabular-nums text-foreground ${inline ? "text-sm" : "text-lg"}`} role="timer" aria-live="off">{formatElapsed(elapsedMs)}</span>
          <span className="truncate text-[10px] text-muted-foreground">/ {formatElapsed(targetMs)} goal</span>
        </div>
        {!inline && <div className="mt-1 h-1 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Focus session goal progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>}
      </div>
      <Button
        type="button"
        size="icon"
        variant="outline"
        className={inline ? "h-8 w-8 shrink-0" : "h-9 w-9 shrink-0"}
        aria-label={session.running ? "Pause focus timer" : "Resume focus timer"}
        title={session.running ? "Pause timer" : "Resume timer"}
        disabled={saving}
        onClick={session.running ? pause : resume}
      >
        {session.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
      <Button type="button" size="icon" className={inline ? "h-8 w-8 shrink-0" : "h-9 w-9 shrink-0"} aria-label="Finish and save focus session" title="Finish and save session" disabled={saving} onClick={() => void finish()}>
        <Check className="h-4 w-4" />
      </Button>
    </section>
  );
}
