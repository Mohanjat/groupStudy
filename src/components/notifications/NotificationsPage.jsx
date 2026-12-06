"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Bell, CheckCheck, Flame, MessageCircle, Sparkles, Target, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { PullToRefresh } from "@/components/app/PullToRefresh";
import { listNotifications, markNotificationsRead } from "@/lib/actions-client";

const ICONS = {
  session: Sparkles,
  reaction: MessageCircle,
  goal: Target,
  streak: Flame,
  group: Users,
  system: Bell,
};

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => listNotifications(),
  });

  const markAll = useMutation({
    mutationFn: () => markNotificationsRead({ data: {} }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success("All caught up");
    },
  });

  const markOne = useMutation({
    mutationFn: (id) => markNotificationsRead({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries()}>
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : "You're all caught up."}
        actions={
          notifications.length > 0 && (
            <Button variant="outline" onClick={() => markAll.mutate()} disabled={markAll.isPending || !unread}>
              <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
              Mark all read
            </Button>
          )
        }
      />

      {isLoading ? (
        <div className="space-y-2">
          <div className="h-16 animate-pulse rounded-lg bg-card" />
          <div className="h-16 animate-pulse rounded-lg bg-card" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Nothing here yet"
          description="Session updates, reactions and crew activity will land here."
        />
      ) : (
        <ul className="overflow-hidden rounded-xl border border-border bg-card">
          {notifications.map((n) => {
            const Icon = ICONS[n.type] || Bell;
            return (
              <li key={n.id} className={n.read ? "" : "bg-primary/[0.04]"}>
                <Link
                  href={n.link || "/dashboard"}
                  onClick={() => !n.read && markOne.mutate(n.id)}
                  className="flex items-start gap-3 border-b border-border px-4 py-3 transition-colors last:border-0 hover:bg-secondary/40"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground">{n.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{n.message}</p>
                  </div>
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
    </PullToRefresh>
  );
}
