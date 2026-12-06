"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, LogIn, Plus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { CreateGroupDialog } from "@/components/groups/CreateGroupDialog";
import { getGroupsOverview, joinGroup, respondInvitation } from "@/lib/groups-client";
import { fmtDuration, fmtHours, initialsOf } from "@/lib/study";

export function GroupsPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["groups"], queryFn: () => getGroupsOverview() });
  const groups = data?.groups || [];
  const invites = data?.invites || [];

  const join = useMutation({
    mutationFn: () => joinGroup({ data: { code } }),
    onSuccess: (result) => {
      setCode("");
      toast.success(result.already ? "You're already in that crew" : "You joined the crew");
      router.push(`/groups/${result.group_id}`);
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ["groups"] }),
        queryClient.invalidateQueries({ queryKey: ["bootstrap"] }),
      ]).catch(() => {
        toast.error("You joined the crew, but the crew list could not refresh. Reload the page to update it.");
      });
    },
    onError: (e) => toast.error(e?.message || "Could not join that crew"),
  });

  const respond = useMutation({
    mutationFn: ({ id, accept }) => respondInvitation({ data: { invitation_id: id, accept } }),
    onSuccess: (_r, vars) => {
      toast.success(vars.accept ? "Invite accepted" : "Invite declined");
      void queryClient.invalidateQueries().catch(() => {
        toast.error("Your invite was updated, but the page could not refresh. Please reload.");
      });
    },
    onError: (e) => toast.error(e?.message || "Could not update that invite"),
  });

  const copyCode = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      toast.success("Invite code copied");
      setTimeout(() => setCopied(""), 2000);
    } catch {
      toast.error("Copy failed — select the code manually.");
    }
  };

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader
        title="Crews"
        subtitle="Private groups for the people who keep you honest."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Create crew
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">Join with an invite code</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Your friend sends a six-character code.</p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim().length < 4) {
                toast.error("Enter the full invite code.");
                return;
              }
              join.mutate();
            }}
          >
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              className="h-10 font-mono tracking-[0.2em]"
              maxLength={12}
            />
            <Button type="submit" variant="outline" className="h-10" disabled={join.isPending}>
              <LogIn className="mr-1.5 h-3.5 w-3.5" />
              Join
            </Button>
          </form>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">Pending invites</h2>
          {invites.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">No invitations waiting.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {invites.map((invite) => (
                <li key={invite.id} className="rounded-md border border-border bg-background p-2.5">
                  <p className="text-xs font-semibold text-foreground">{invite.group_name}</p>
                  <p className="text-[11px] text-muted-foreground">from {invite.inviter_name}</p>
                  <div className="mt-2 flex gap-1.5">
                    <Button
                      size="sm"
                      className="h-7 flex-1 text-[11px]"
                      onClick={() => respond.mutate({ id: invite.id, accept: true })}
                    >
                      <Check className="mr-1 h-3 w-3" /> Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 flex-1 text-[11px]"
                      onClick={() => respond.mutate({ id: invite.id, accept: false })}
                    >
                      <X className="mr-1 h-3 w-3" /> Decline
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-40 animate-pulse rounded-lg bg-card" />
          <div className="h-40 animate-pulse rounded-lg bg-card" />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No crews yet"
          description="Create a crew and share the invite code with your friends, wherever they're studying from."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Create your first crew
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group) => (
            <div key={group.id} className="flex flex-col rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-heading text-sm font-semibold text-foreground">{group.name}</h3>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {group.description || "No description yet."}
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  {group.member_count} {group.member_count === 1 ? "member" : "members"}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1">
                {group.members.map((m) => (
                  <span
                    key={m.email}
                    title={m.name}
                    className="grid h-7 w-7 place-items-center overflow-hidden rounded-full border-2 border-card bg-secondary text-[9px] font-bold text-foreground"
                  >
                    {m.avatar_url ? <img src={m.avatar_url} alt="" className="h-full w-full object-cover" /> : initialsOf(m.name, m.email)}
                  </span>
                ))}
                {group.member_count > group.members.length && (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-secondary text-[9px] font-bold text-muted-foreground">
                    +{group.member_count - group.members.length}
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Today</p>
                  <p className="num text-xs font-bold text-foreground">{fmtDuration(group.today)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Week</p>
                  <p className="num text-xs font-bold text-foreground">{fmtHours(group.week)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Active</p>
                  <p className="num text-xs font-bold text-foreground">
                    {group.studied_today}/{group.member_count}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyCode(group.invite_code)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] text-foreground"
                >
                  {copied === group.invite_code ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                  {group.invite_code}
                </button>
                <Button asChild size="sm" variant="ghost" className="ml-auto h-8 text-xs">
                  <Link href={`/groups/${group.id}`}>
                    Open <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateGroupDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
    </PullToRefresh>
  );
}
