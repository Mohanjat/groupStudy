import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { saveSession } from "@/lib/actions-client";
import { SUBJECT_PRESETS, fmtDuration, minutesBetween, todayKey } from "@/lib/study";

const emptyForm = {
  date: "",
  start_time: "19:00",
  end_time: "20:00",
  subject: "",
  topic: "",
  notes: "",
  resource_url: "",
};

function SessionForm({ initial, onSubmit, onCancel, submitting, error }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const duration = minutesBetween(form.start_time, form.end_time);
  const overnight = form.end_time <= form.start_time;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...form, subject: form.subject.trim(), topic: form.topic.trim() });
      }}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="session-date">Date</Label>
          <Input
            id="session-date"
            type="date"
            value={form.date}
            onChange={(e) => set("date", e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Duration</Label>
          <div className="flex h-10 items-center gap-2 rounded-md border border-border bg-secondary px-3 text-sm">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-semibold text-foreground num">{fmtDuration(duration)}</span>
            {overnight && <span className="text-[11px] text-muted-foreground">ends next day</span>}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="start-time">Start</Label>
          <Input
            id="start-time"
            type="time"
            value={form.start_time}
            onChange={(e) => set("start_time", e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end-time">End</Label>
          <Input
            id="end-time"
            type="time"
            value={form.end_time}
            onChange={(e) => set("end_time", e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="session-subject">Subject</Label>
        <Input
          id="session-subject"
          value={form.subject}
          onChange={(e) => set("subject", e.target.value)}
          placeholder="DSA, SQL, System design…"
          maxLength={60}
          required
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {SUBJECT_PRESETS.slice(0, 8).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => set("subject", s)}
              className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="session-topic">Topic</Label>
        <Input
          id="session-topic"
          value={form.topic}
          onChange={(e) => set("topic", e.target.value)}
          placeholder="Dynamic programming"
          maxLength={120}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="session-notes">Notes (optional)</Label>
        <Textarea
          id="session-notes"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="What clicked today? What needs another pass?"
          rows={3}
          maxLength={2000}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="session-resource">Resource link (optional)</Label>
        <Input
          id="session-resource"
          value={form.resource_url}
          onChange={(e) => set("resource_url", e.target.value)}
          placeholder="https://…"
          maxLength={600}
        />
      </div>

      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>}

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : initial.id ? "Save changes" : "Log session"}
        </Button>
      </div>
    </form>
  );
}

export function SessionDialog({ open, onOpenChange, session, defaultDate }) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: (payload) => saveSession({ data: payload }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success(session ? "Session updated" : "Session logged");
      onOpenChange(false);
    },
    onError: (err) => setError(err?.message || "Could not save this session"),
  });

  useEffect(() => {
    if (open) setError("");
  }, [open]);

  const initial = session
    ? {
        id: session.id,
        date: session.date,
        start_time: session.start_time,
        end_time: session.end_time,
        subject: session.subject,
        topic: session.topic || "",
        notes: session.notes || "",
        resource_url: session.resource_url || "",
      }
    : { ...emptyForm, date: defaultDate || todayKey() };

  const body = (
    <SessionForm
      key={session?.id || defaultDate || "new"}
      initial={initial}
      submitting={mutation.isPending}
      error={error}
      onSubmit={(payload) => {
        if (!payload.subject) {
          setError("Give the session a subject.");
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
            <DrawerTitle>{session ? "Edit session" : "Log a study session"}</DrawerTitle>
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
          <DialogTitle>{session ? "Edit session" : "Log a study session"}</DialogTitle>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
