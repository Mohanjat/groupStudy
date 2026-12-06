import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveCheckIn } from "@/lib/actions-client";

const MOODS = [
  { value: "great", label: "Great" },
  { value: "focused", label: "Focused" },
  { value: "okay", label: "Okay" },
  { value: "tired", label: "Tired" },
  { value: "rough", label: "Rough" },
];

export function CheckInCard({ date, checkin }) {
  const queryClient = useQueryClient();
  const [intention, setIntention] = useState("");
  const [reflection, setReflection] = useState("");
  const [mood, setMood] = useState("focused");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setIntention(checkin?.intention || "");
    setReflection(checkin?.reflection || "");
    setMood(checkin?.mood || "focused");
    setSaved(!!(checkin?.intention || checkin?.reflection));
  }, [checkin?.id, checkin?.intention, checkin?.reflection, checkin?.mood]);

  const mutation = useMutation({
    mutationFn: () => saveCheckIn({ data: { date, intention, reflection, mood } }),
    onSuccess: async () => {
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Check-in saved");
    },
    onError: (e) => toast.error(e?.message || "Could not save your check-in"),
  });

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-[15px] font-semibold text-foreground">Daily check-in</h2>
        {saved && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success">
            <Check className="h-3 w-3" /> saved
          </span>
        )}
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">One line before and after the work.</p>

      <form
        className="mt-3 space-y-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <Input
          value={intention}
          onChange={(e) => setIntention(e.target.value)}
          placeholder="Today I intend to…"
          className="h-9 text-xs"
          maxLength={300}
        />
        <Input
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="What actually got done?"
          className="h-9 text-xs"
          maxLength={600}
        />
        <div className="flex flex-wrap gap-1">
          {MOODS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMood(m.value)}
              className={`rounded-full border px-2 py-1 text-[10px] font-semibold transition-colors ${
                mood === m.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <Button type="submit" size="sm" variant="outline" className="h-8 w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Saving…" : saved ? "Update check-in" : "Save check-in"}
        </Button>
      </form>
    </section>
  );
}
