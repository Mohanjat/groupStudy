import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAppData } from "@/lib/AppDataContext";
import { saveGoal } from "@/lib/actions-client";
import { uid } from "@/lib/study";

function GoalForm({ initial, groups, onSubmit, onCancel, submitting, error }) {
  const [form, setForm] = useState(initial);
  const [milestone, setMilestone] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const addMilestone = () => {
    if (!milestone.trim()) return;
    set("milestones", [...form.milestones, { id: uid(), title: milestone.trim(), done: false, due_date: "" }]);
    setMilestone("");
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...form, title: form.title.trim() });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="goal-title">Goal</Label>
        <Input
          id="goal-title"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Solve 300 DSA problems"
          maxLength={120}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="goal-category">Category</Label>
          <Input
            id="goal-category"
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
            placeholder="DSA, System design, SQL…"
            maxLength={60}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="goal-date">Target date</Label>
          <Input id="goal-date" type="date" value={form.target_date} onChange={(e) => set("target_date", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Priority</Label>
          <Select value={form.priority} onValueChange={(v) => set("priority", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="goal-daily">Daily target (minutes)</Label>
          <Input
            id="goal-daily"
            type="number"
            min="0"
            max="720"
            value={form.daily_target_minutes || ""}
            onChange={(e) => set("daily_target_minutes", Number(e.target.value))}
            placeholder="60"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="goal-desc">Description</Label>
        <Textarea
          id="goal-desc"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Why this matters and how you'll know it's done."
          rows={2}
          maxLength={600}
        />
      </div>

      <div className="space-y-2">
        <Label>Milestones</Label>
        <div className="space-y-1.5">
          {form.milestones.map((m) => (
            <div key={m.id} className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${m.done ? "bg-success" : "bg-border"}`} />
              <span className="flex-1 truncate text-xs font-medium text-foreground">{m.title}</span>
              <button
                type="button"
                onClick={() => set("milestones", form.milestones.filter((x) => x.id !== m.id))}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Remove milestone"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={milestone}
            onChange={(e) => setMilestone(e.target.value)}
            placeholder="Add a milestone"
            maxLength={140}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addMilestone();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={addMilestone}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-3 rounded-md border border-border bg-background p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-foreground">Share with crew</p>
            <p className="text-[11px] text-muted-foreground">Let your crew see this goal and its progress.</p>
          </div>
          <Switch checked={form.share_with_group} onCheckedChange={(v) => set("share_with_group", v)} />
        </div>
        {form.share_with_group && groups.length > 0 && (
          <Select value={form.group_id || groups[0].id} onValueChange={(v) => set("group_id", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a crew" />
            </SelectTrigger>
            <SelectContent>
              {groups.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : initial.id ? "Save goal" : "Create goal"}
        </Button>
      </div>
    </form>
  );
}

export function GoalDialog({ open, onOpenChange, goal }) {
  const isMobile = useIsMobile();
  const { groups } = useAppData();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: (payload) => saveGoal({ data: payload }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success(goal ? "Goal updated" : "Goal created");
      onOpenChange(false);
    },
    onError: (err) => setError(err?.message || "Could not save this goal"),
  });

  useEffect(() => {
    if (open) setError("");
  }, [open]);

  const initial = goal
    ? {
        id: goal.id,
        title: goal.title,
        description: goal.description || "",
        category: goal.category || "",
        target_date: goal.target_date || "",
        priority: goal.priority || "medium",
        share_with_group: !!goal.share_with_group,
        group_id: goal.group_id || "",
        daily_target_minutes: goal.daily_target_minutes || 0,
        milestones: goal.milestones || [],
      }
    : {
        title: "",
        description: "",
        category: "",
        target_date: "",
        priority: "medium",
        share_with_group: false,
        group_id: "",
        daily_target_minutes: 0,
        milestones: [],
      };

  const body = (
    <GoalForm
      key={goal?.id || "new"}
      initial={initial}
      groups={groups}
      submitting={mutation.isPending}
      error={error}
      onSubmit={(payload) => {
        if (!payload.title) {
          setError("Give the goal a title.");
          return;
        }
        mutation.mutate(payload);
      }}
      onCancel={() => onOpenChange(false)}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[92vh]">
          <DrawerHeader>
            <DrawerTitle>{goal ? "Edit goal" : "New goal"}</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{goal ? "Edit goal" : "New goal"}</DialogTitle>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
