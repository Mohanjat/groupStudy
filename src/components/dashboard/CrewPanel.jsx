import Link from "next/link";
import { ArrowRight, Trophy, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/EmptyState";
import { ActivityCard } from "@/components/feed/ActivityCard";
import { fmtDuration, fmtHours, initialsOf } from "@/lib/study";

export function CrewPanel({ feed, leaderboard, groupSummary }) {
  if (!groupSummary) {
    return (
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-heading text-[15px] font-semibold text-foreground">Your crew</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Studying alone is how streaks die. Create a crew, share the invite code, and let everyone see the work.
        </p>
        <Button asChild size="sm" className="mt-3 w-full">
          <Link href="/groups">
            <UserPlus className="mr-1.5 h-3.5 w-3.5" />
            Create or join a crew
          </Link>
        </Button>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate font-heading text-[15px] font-semibold text-foreground">{groupSummary.name}</h2>
            <p className="text-[11px] text-muted-foreground">
              {groupSummary.studied_today}/{groupSummary.member_count} studied today ·{" "}
              <span className="num">{fmtHours(groupSummary.week)}</span> this week
            </p>
          </div>
          <Button asChild size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-muted-foreground">
            <Link href="/feed" aria-label="Open crew feed">
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <div className="space-y-2 p-3">
          {feed.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Quiet in here"
              description="Log a session and it will show up for everyone in your crew."
            />
          ) : (
            feed.slice(0, 3).map((activity) => <ActivityCard key={activity.id} activity={activity} compact />)
          )}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="inline-flex items-center gap-1.5 font-heading text-[15px] font-semibold text-foreground">
            <Trophy className="h-4 w-4 text-warning" />
            This week
          </h2>
          <Link href="/leaderboard" className="text-[11px] font-semibold text-primary hover:underline">
            Full board
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {leaderboard.map((m) => (
            <li key={m.email} className={`flex items-center gap-2.5 px-4 py-2 ${m.isMe ? "bg-primary/5" : ""}`}>
              <span className="num w-4 text-[11px] font-bold text-muted-foreground">{m.rank}</span>
              <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-[9px] font-bold text-foreground">
                {m.avatar_url ? <img src={m.avatar_url} alt="" className="h-full w-full object-cover" /> : initialsOf(m.name, m.email)}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                {m.isMe ? "You" : m.name}
              </span>
              <span className="num text-[11px] font-semibold text-foreground">{fmtDuration(m.week)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
