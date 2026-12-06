import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Flag, MessageCircle, Send, Sparkles, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ReactionBar } from "@/components/feed/ReactionBar";
import { useAppData } from "@/lib/AppDataContext";
import { addComment } from "@/lib/groups-client";
import { fmtDuration, formatKeyShort, initialsOf, timeLabel } from "@/lib/study";

const TYPE_ICON = {
  session: Sparkles,
  goal_completed: CheckCircle2,
  milestone: Flag,
  joined: UserPlus,
  announcement: Flag,
};

export function ActivityCard({ activity, compact = false }) {
  const { user, profile } = useAppData();
  const queryClient = useQueryClient();
  const [reactions, setReactions] = useState(activity.reactions || []);
  const [comments, setComments] = useState(activity.comments || []);
  const [draft, setDraft] = useState("");
  const [showComments, setShowComments] = useState(false);

  const comment = useMutation({
    mutationFn: (content) => addComment({ data: { activity_id: activity.id, content } }),
    onMutate: (content) => {
      const previous = comments;
      setComments([
        ...previous,
        {
          id: `pending-${Date.now()}`,
          author_email: user?.email || "",
          author_name: profile?.full_name || "You",
          content,
          created_date: new Date().toISOString(),
        },
      ]);
      setDraft("");
      return { previous };
    },
    onError: (e, content, ctx) => {
      if (ctx?.previous) setComments(ctx.previous);
      setDraft(content);
      toast.error(e?.message || "Could not post that comment");
    },
    onSuccess: async (result) => {
      setComments(result.comments);
      await queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  const Icon = TYPE_ICON[activity.type] || Sparkles;
  const isSession = activity.type === "session";

  const headline = isSession
    ? `${activity.actor_name} studied ${activity.subject}${activity.topic ? ` · ${activity.topic}` : ""}`
    : activity.type === "goal_completed"
      ? `${activity.actor_name} ${activity.message || "completed a goal"}`
      : activity.type === "joined"
        ? `${activity.actor_name} joined the crew`
        : activity.type === "announcement"
          ? `${activity.actor_name} posted an announcement`
          : `${activity.actor_name} ${activity.message || "shared an update"}`;

  return (
    <div className="rounded-lg border border-border bg-card p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-[10px] font-bold text-foreground">
          {activity.actor_avatar ? (
            <img src={activity.actor_avatar} alt="" className="h-full w-full object-cover" />
          ) : (
            initialsOf(activity.actor_name, activity.actor_email)
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold leading-relaxed text-foreground">{headline}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Icon className="h-3 w-3" />
              {isSession && activity.session_date ? formatKeyShort(activity.session_date) : "Just now"}
            </span>
            {activity.group_name && <span className="truncate">{activity.group_name}</span>}
            {isSession && activity.duration_minutes > 0 && (
              <span className="num rounded-md border border-border px-1.5 py-0.5 font-semibold text-foreground">
                {fmtDuration(activity.duration_minutes)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <ReactionBar
          activity={{ ...activity, reactions }}
          currentUserEmail={user?.email}
          onUpdated={({ reactions: next }) => setReactions(next)}
        />
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          {comments.length > 0 ? `${comments.length} comment${comments.length === 1 ? "" : "s"}` : "Comment"}
        </button>
      </div>

      {(showComments || (!compact && comments.length > 0)) && (
        <div className="mt-2 space-y-2 border-t border-border pt-2">
          {comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary text-[8px] font-bold text-foreground">
                {initialsOf(c.author_name, c.author_email)}
              </span>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{c.author_name}</span> {c.content}
              </p>
            </div>
          ))}
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) comment.mutate(draft.trim());
            }}
          >
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Send some encouragement…"
              className="h-8 text-xs"
              maxLength={400}
            />
            <Button type="submit" size="icon" className="h-8 w-8 shrink-0" disabled={comment.isPending || !draft.trim()}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
