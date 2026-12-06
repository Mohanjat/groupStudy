"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Copy, LogOut, Megaphone, Send, Trash2, Trophy, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ActivityCard } from "@/components/feed/ActivityCard";
import { EmptyState } from "@/components/app/EmptyState";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import {
  getGroupDetail,
  inviteMember,
  leaveGroup,
  postAnnouncement,
  removeMember,
} from "@/lib/groups-client";
import { fmtDuration, fmtHours, initialsOf } from "@/lib/study";

export function GroupDetailPage({ groupId }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [removing, setRemoving] = useState(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["group", groupId],
    queryFn: () => getGroupDetail({ data: { group_id: groupId } }),
  });

  const refresh = () => queryClient.invalidateQueries();

  const invite = useMutation({
    mutationFn: () => inviteMember({ data: { group_id: groupId, email: inviteEmail.trim() } }),
    onSuccess: async (result) => {
      setInviteEmail("");
      await refresh();
      if (result.emailSent) toast.success("Invitation email sent");
      else toast.error("Invitation saved, but the email could not be sent. Check SMTP settings.");
    },
    onError: (e) => toast.error(e?.message || "Could not send that invite"),
  });

  const announce = useMutation({
    mutationFn: () => postAnnouncement({ data: { group_id: groupId, content: announcement.trim() } }),
    onSuccess: async () => {
      setAnnouncement("");
      await refresh();
      toast.success("Announcement posted");
    },
    onError: (e) => toast.error(e?.message || "Could not post that announcement"),
  });

  const leave = useMutation({
    mutationFn: () => leaveGroup({ data: { group_id: groupId } }),
    onSuccess: () => {
      toast.success("You left the crew");
      router.push("/groups");
      queryClient.invalidateQueries();
    },
    onError: (e) => toast.error(e?.message || "Could not leave that crew"),
  });

  const remove = useMutation({
    mutationFn: (email) => removeMember({ data: { group_id: groupId, email } }),
    onSuccess: async () => {
      setRemoving(null);
      await refresh();
      toast.success("Member removed");
    },
    onError: (e) => toast.error(e?.message || "Could not remove that member"),
  });

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(data.group.invite_code);
      setCopied(true);
      toast.success("Invite code copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed — select the code manually.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        {error?.message || "This crew could not be loaded."}
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {data.group.name}
              </h1>
              {data.isOwner && (
                <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                  owner
                </span>
              )}
            </div>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              {data.group.description || "No description yet."}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px] font-semibold tracking-[0.16em] text-foreground"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                {data.group.invite_code}
              </button>
              <span className="text-[11px] text-muted-foreground">
                {data.stats.member_count} members · {data.stats.studied_today} studied today
              </span>
            </div>
          </div>
          <Button variant="outline" size="sm" className="shrink-0" onClick={() => setLeaveOpen(true)}>
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Leave crew
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Today", value: fmtDuration(data.stats.today) },
            { label: "This week", value: fmtHours(data.stats.week) },
            { label: "All time", value: fmtHours(data.stats.total) },
            { label: "Shared goals", value: data.sharedGoals.length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-border bg-background px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{stat.label}</p>
              <p className="mt-0.5 font-heading text-base font-bold text-foreground num">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <h2 className="font-heading text-[15px] font-semibold text-foreground">Crew activity</h2>
              <p className="text-[11px] text-muted-foreground">Sessions, milestones and joins, newest first.</p>
            </div>
            <div className="space-y-2 p-3">
              {data.activities.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No activity yet"
                  description="Once someone logs a session it shows up here for the whole crew."
                />
              ) : (
                data.activities.map((activity) => <ActivityCard key={activity.id} activity={activity} compact />)
              )}
            </div>
          </section>

          {data.sharedGoals.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-heading text-[15px] font-semibold text-foreground">Goals shared with the crew</h2>
              <ul className="mt-2 divide-y divide-border">
                {data.sharedGoals.map((goal) => (
                  <li key={goal.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 truncate text-xs font-medium text-foreground">{goal.title}</p>
                      <span className="num shrink-0 text-[11px] font-semibold text-foreground">{goal.progress}%</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground">{goal.owner}</p>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className={`h-full rounded-full ${goal.status === "completed" ? "bg-success" : "bg-primary"}`}
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="inline-flex items-center gap-1.5 font-heading text-[15px] font-semibold text-foreground">
              <Megaphone className="h-4 w-4 text-muted-foreground" />
              Announcements
            </h2>
            {data.group.announcements.length === 0 ? (
              <p className="mt-1.5 text-xs text-muted-foreground">Nothing posted yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.group.announcements.map((a) => (
                  <li key={a.id} className="rounded-md border border-border bg-background p-2.5">
                    <p className="text-xs leading-relaxed text-foreground">{a.content}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">{a.author_name}</p>
                  </li>
                ))}
              </ul>
            )}
            {data.isOwner && (
              <form
                className="mt-3 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (announcement.trim().length < 2) return;
                  announce.mutate();
                }}
              >
                <Textarea
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  placeholder="This week: 20 hours each. Check in Sunday night."
                  rows={2}
                  maxLength={500}
                />
                <Button type="submit" size="sm" disabled={announce.isPending}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Post to crew
                </Button>
              </form>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="inline-flex items-center gap-1.5 font-heading text-[15px] font-semibold text-foreground">
                <Trophy className="h-4 w-4 text-warning" />
                This week
              </h2>
            </div>
            <ul className="divide-y divide-border">
              {data.leaderboard.map((m) => (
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

          <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="font-heading text-[15px] font-semibold text-foreground">Members</h2>
            <ul className="mt-2 space-y-1">
              {data.members.map((m) => (
                <li key={m.email} className="flex items-center gap-2 rounded-md px-1 py-1.5">
                  <Link href={`/groups/${groupId}/members/${encodeURIComponent(m.email)}`} aria-label={`View ${m.name}'s profile`} className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-[9px] font-bold text-foreground hover:ring-2 hover:ring-primary">
                    {m.avatar_url ? <img src={m.avatar_url} alt="" className="h-full w-full object-cover" /> : initialsOf(m.name, m.email)}
                  </Link>
                  <Link href={`/groups/${groupId}/members/${encodeURIComponent(m.email)}`} className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground">
                      {m.name}
                      {m.email === data.group.owner_email && (
                        <span className="ml-1 text-[9px] uppercase tracking-wide text-muted-foreground">owner</span>
                      )}
                    </p>
                    <p className="num text-[10px] text-muted-foreground">
                      {fmtDuration(m.today)} today · {m.streak}d streak
                    </p>
                  </Link>
                  {data.isOwner && m.email !== data.group.owner_email && (
                    <button
                      type="button"
                      onClick={() => setRemoving(m)}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${m.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <form
              className="mt-3 space-y-2 border-t border-border pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!inviteEmail.trim()) return;
                invite.mutate();
              }}
            >
              <label className="text-[11px] font-medium text-muted-foreground" htmlFor="invite-email">
                Invite by email
              </label>
              <div className="flex gap-1.5">
                <Input
                  id="invite-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="friend@email.com"
                  className="h-9 text-xs"
                />
                <Button type="submit" size="icon" variant="outline" className="h-9 w-9 shrink-0" disabled={invite.isPending}>
                  <UserPlus className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </section>
        </aside>
      </div>

      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave {data.group.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Your sessions stay in your own log, but they stop appearing in this crew&apos;s feed. You can rejoin with
              the invite code.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => leave.mutate()}
            >
              Leave crew
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!removing} onOpenChange={(v) => !v && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access to this crew&apos;s feed and leaderboard. They can be invited again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => removing && remove.mutate(removing.email)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </PullToRefresh>
  );
}
