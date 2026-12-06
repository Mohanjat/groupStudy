"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { MessagesSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { ActivityCard } from "@/components/feed/ActivityCard";
import { getFeed } from "@/lib/groups-client";
import { cn } from "@/lib/utils";

export function FeedPage() {
  const [groupId, setGroupId] = useState("");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["feed", groupId],
    queryFn: () => getFeed({ data: { group_id: groupId } }),
  });

  const groups = data?.groups || [];
  const activities = data?.activities || [];

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div>
      <PageHeader
        title="Crew feed"
        subtitle="What everyone actually did today. React, encourage, keep going."
        actions={
          <Button asChild variant="outline">
            <Link href="/sessions">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Log a session
            </Link>
          </Button>
        }
      />

      {groups.length > 0 && (
        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setGroupId("")}
            className={cn(
              "chip shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              groupId === "" ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground",
            )}
          >
            All crews
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupId(g.id)}
              className={cn(
                "chip shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                groupId === g.id ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground",
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-lg bg-card" />
          <div className="h-28 animate-pulse rounded-lg bg-card" />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="Your feed is empty because you're not in a crew"
          description="Create a crew or join one with an invite code, then every logged session shows up here."
          action={
            <Button asChild>
              <Link href="/groups">Find your crew</Link>
            </Button>
          }
        />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No activity yet"
          description="Log a study session and it lands here for your crew to see and react to."
          action={
            <Button asChild>
              <Link href="/sessions">Log a session</Link>
            </Button>
          }
        />
      ) : (
        <div className="mx-auto max-w-2xl space-y-2.5">
          {activities.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}
