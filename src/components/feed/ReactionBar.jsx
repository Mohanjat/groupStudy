import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addReaction } from "@/lib/groups-client";
import { cn } from "@/lib/utils";

const EMOJIS = ["🔥", "💪", "👏", "🚀"];

export function ReactionBar({ activity, currentUserEmail, onUpdated }) {
  const queryClient = useQueryClient();
  const reactions = activity.reactions || [];

  const mutation = useMutation({
    mutationFn: (emoji) => addReaction({ data: { activity_id: activity.id, emoji } }),
    onMutate: (emoji) => {
      const previous = reactions;
      const mine = previous.some((r) => r.emoji === emoji && r.user_email === currentUserEmail);
      const next = mine
        ? previous.filter((r) => !(r.emoji === emoji && r.user_email === currentUserEmail))
        : [...previous, { emoji, user_email: currentUserEmail, user_name: "" }];
      onUpdated?.({ reactions: next });
      return { previous };
    },
    onError: (e, _emoji, ctx) => {
      if (ctx?.previous) onUpdated?.({ reactions: ctx.previous });
      toast.error(e?.message || "Could not add that reaction");
    },
    onSuccess: async (result) => {
      onUpdated?.({ reactions: result.reactions });
      await queryClient.invalidateQueries({ queryKey: ["feed"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="flex flex-wrap items-center gap-1">
      {EMOJIS.map((emoji) => {
        const mine = reactions.some((r) => r.emoji === emoji && r.user_email === currentUserEmail);
        const count = reactions.filter((r) => r.emoji === emoji).length;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => mutation.mutate(emoji)}
            className={cn(
              "reaction-button inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] transition-colors",
              mine
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground",
            )}
            aria-label={`React ${emoji}`}
          >
            <span className="text-xs leading-none">{emoji}</span>
            {count > 0 && <span className="num font-semibold">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
