"use client";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CalendarDays, Clock3, Flag, MapPin, Target, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { getCrewMemberProfile } from "@/lib/groups-client";
import { fmtDuration, initialsOf } from "@/lib/study";

function Stat({ label, value, icon: Icon }) {
  return <div className="rounded-lg border border-border bg-card p-3"><div className="flex items-center gap-2 text-muted-foreground"><Icon className="h-3.5 w-3.5"/><span className="text-[10px] uppercase tracking-wide">{label}</span></div><p className="num mt-1 font-heading text-lg font-bold text-foreground">{value}</p></div>;
}

export function CrewMemberProfilePage({ groupId, memberEmail }) {
  const { data: pages, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["crew-member-profile", groupId, memberEmail],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getCrewMemberProfile({ data: { group_id: groupId, email: memberEmail, page: pageParam } }),
    getNextPageParam: (lastPage, allPages) => lastPage.hasMoreSessions ? allPages.length : undefined,
  });

  if (isLoading) return <div className="space-y-4"><div className="h-28 animate-pulse rounded-xl bg-card"/><div className="h-24 animate-pulse rounded-xl bg-card"/><div className="h-48 animate-pulse rounded-xl bg-card"/></div>;
  if (isError || !pages?.pages[0]) return <div><PageHeader title="Member profile"/><div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground">We couldn&apos;t load this crew member&apos;s profile. Please try again.</div><Button asChild variant="outline" className="mt-4"><Link href={`/groups/${groupId}`}><ArrowLeft className="mr-2 h-4 w-4"/>Back to crew</Link></Button></div>;

  const data = pages.pages[0];
  const sessions = pages.pages.flatMap((page) => page.sessions);
  const { member, stats, goals, canViewHistory, group } = data;
  return <div>
    <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2"><Link href={`/groups/${groupId}`}><ArrowLeft className="mr-2 h-4 w-4"/>Back to {group.name}</Link></Button>
    <PageHeader title="Crew profile" subtitle={`Study profile and shared activity in ${group.name}.`} />

    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-lg font-bold text-foreground">
          {member.avatar_url ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover"/> : initialsOf(member.full_name, member.email)}
        </span>
        <div className="min-w-0 flex-1"><h2 className="font-heading text-xl font-bold text-foreground">{member.full_name}</h2><p className="mt-0.5 truncate text-xs text-muted-foreground">{member.email}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {member.profession && <span className="inline-flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5"/>{member.profession}</span>}
            {member.city && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5"/>{member.city}</span>}
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {member.career_goal && <div className="rounded-lg bg-background p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Career goal</p><p className="mt-1 text-sm font-medium text-foreground">{member.career_goal}</p></div>}
        {member.target_role && <div className="rounded-lg bg-background p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Target role</p><p className="mt-1 text-sm font-medium text-foreground">{member.target_role}</p></div>}
        <div className="rounded-lg bg-background p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Daily study target</p><p className="mt-1 text-sm font-medium text-foreground">{member.daily_target_hours} hours</p></div>
        {member.study_days.length > 0 && <div className="rounded-lg bg-background p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Study days</p><p className="mt-1 text-sm font-medium text-foreground">{member.study_days.join(", ")}</p></div>}
      </div>
      {member.interests.length > 0 && <div className="mt-4"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Interests</p><div className="mt-2 flex flex-wrap gap-1.5">{member.interests.map((interest) => <span key={interest} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-foreground">{interest}</span>)}</div></div>}
    </section>

    {!canViewHistory ? <div className="mt-4 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">{member.full_name} has chosen not to share their study history with the crew.</div> : <>
      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Total study time" value={fmtDuration(stats.total_minutes)} icon={Clock3}/>
        <Stat label="Sessions logged" value={stats.session_count} icon={BookOpen}/>
        <Stat label="Active study days" value={stats.active_days} icon={CalendarDays}/>
      </section>
      <section className="mt-4 rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3"><h2 className="font-heading text-sm font-semibold text-foreground">Study history</h2><p className="text-[11px] text-muted-foreground">Most recent sessions, up to 100 entries.</p></div>
        {sessions.length ? <ul className="divide-y divide-border">{sessions.map((session, index) => <li key={`${session.date}-${session.start_time}-${index}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-foreground">{session.subject}{session.topic ? <span className="font-normal text-muted-foreground"> · {session.topic}</span> : null}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{session.date}{session.start_time ? ` at ${session.start_time}` : ""}</p></div><span className="num text-xs font-semibold text-foreground">{fmtDuration(session.duration_minutes)}</span></li>)}</ul> : <p className="px-4 py-8 text-center text-sm text-muted-foreground">No study sessions have been logged yet.</p>}
        {hasNextPage && <div className="border-t border-border p-3 text-center"><Button variant="outline" size="sm" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage}>{isFetchingNextPage ? "Loading…" : "Load older sessions"}</Button></div>}
      </section>
    </>}

    {goals.length > 0 && <section className="mt-4 rounded-xl border border-border bg-card"><div className="border-b border-border px-4 py-3"><h2 className="font-heading text-sm font-semibold text-foreground">Shared goals</h2></div><ul className="divide-y divide-border">{goals.map((goal, index) => <li key={`${goal.title}-${index}`} className="flex items-start gap-3 px-4 py-3"><Target className="mt-0.5 h-4 w-4 shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="text-sm font-medium text-foreground">{goal.title}</p>{goal.description && <p className="mt-0.5 text-xs text-muted-foreground">{goal.description}</p>}</div><span className="inline-flex shrink-0 items-center gap-1 text-[11px] capitalize text-muted-foreground"><Flag className="h-3 w-3"/>{goal.status.replaceAll("_", " ")}</span></li>)}</ul></section>}
  </div>;
}
