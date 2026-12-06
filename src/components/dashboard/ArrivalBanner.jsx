import Link from "next/link";
import { Flame, Play, Plus, Target, Timer, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/app/ProgressRing";
import { fmtDuration, formatKeyLong, greetingFor, initialsOf } from "@/lib/study";
import { FocusTimerControls } from "@/components/app/FocusTimerControls";
import { useTimer } from "@/lib/TimerContext";

export function ArrivalBanner({
  name,
  email,
  avatarUrl,
  today,
  hour,
  todayMinutes,
  targetMinutes,
  streak,
  achievements,
  onStartTimer,
  onLogSession,
  onAddGoal,
}) {
  const { session } = useTimer();
  const pct = targetMinutes ? Math.min(100, (todayMinutes / targetMinutes) * 100) : 0;
  const remaining = Math.max(0, targetMinutes - todayMinutes);
  const earned = (achievements || []).filter((a) => a.earned);

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-xs font-bold text-foreground">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initialsOf(name, email)}
          </span>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {formatKeyLong(today)}
            </p>
            <h1 className="mt-0.5 font-heading text-[22px] font-bold leading-tight tracking-tight text-foreground sm:text-[26px]">
              {greetingFor(hour)}, {String(name || "").split(" ")[0] || "there"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {todayMinutes > 0
                ? `${fmtDuration(todayMinutes)} logged today${remaining > 0 ? `, ${fmtDuration(remaining)} to your target` : ". Target hit."}`
                : "Nothing logged yet. One session is all it takes to start."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1.5 text-[11px] font-semibold text-foreground">
            <Flame className="h-3.5 w-3.5 text-warning" />
            <span className="num">{streak}</span>-day streak
          </span>
          <ProgressRing
            value={pct}
            size={68}
            label={`${Math.round(pct)}%`}
            sublabel={fmtDuration(targetMinutes)}
            tone={pct >= 100 ? "success" : "primary"}
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ${pct >= 100 ? "bg-success" : "bg-primary"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="num">
            {fmtDuration(todayMinutes)} of {fmtDuration(targetMinutes)} today
          </span>
          {earned.length > 0 && (
            <span className="hidden items-center gap-1 sm:inline-flex">
              {earned.slice(0, 3).map((a) => (
                <span key={a.id} className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                  {a.label}
                </span>
              ))}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        {session ? (
          <div className="col-span-2 flex min-w-0 sm:col-span-1 sm:flex-1">
            <FocusTimerControls inline />
          </div>
        ) : (
          <Button onClick={onStartTimer} className="h-9 sm:h-9">
            <Play className="mr-1.5 h-3.5 w-3.5" />
            Start focus session
          </Button>
        )}
        <Button variant="outline" onClick={onLogSession} className="h-9">
          <Timer className="mr-1.5 h-3.5 w-3.5" />
          Log session
        </Button>
        <Button variant="outline" onClick={onAddGoal} className="h-9">
          <Target className="mr-1.5 h-3.5 w-3.5" />
          New goal
        </Button>
        <Button asChild variant="ghost" className="h-9">
          <Link href="/groups">
            <UserPlus className="mr-1.5 h-3.5 w-3.5" />
            Invite friend
          </Link>
        </Button>
      </div>
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}

export const PlusIcon = Plus;
