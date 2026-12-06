import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTimer } from "@/lib/TimerContext";
import { SUBJECT_PRESETS } from "@/lib/study";

function StartTimerForm({ onStart, onCancel }) {
  const [subject, setSubject] = useState("DSA");
  const [topic, setTopic] = useState("");
  const [target, setTarget] = useState("60");

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!subject.trim()) return;
        onStart({ subject: subject.trim(), topic: topic.trim(), targetMinutes: Number(target) });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="timer-subject">Subject</Label>
        <Input
          id="timer-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="DSA, SQL, System design…"
          maxLength={60}
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {SUBJECT_PRESETS.slice(0, 7).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubject(s)}
              className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="timer-topic">Topic (optional)</Label>
        <Input
          id="timer-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Dynamic programming"
          maxLength={120}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Session target</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {["25", "45", "60", "90"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTarget(m)}
              className={`rounded-md border px-2 py-2 text-xs font-semibold transition-colors ${
                target === m
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          <Play className="mr-1.5 h-3.5 w-3.5" />
          Start session
        </Button>
      </div>
    </form>
  );
}

export function StartTimerDialog({ open, onOpenChange }) {
  const isMobile = useIsMobile();
  const { start } = useTimer();

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Start a focus session</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 pb-6">
            <StartTimerForm onStart={start} onCancel={() => onOpenChange(false)} />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start a focus session</DialogTitle>
        </DialogHeader>
        <StartTimerForm onStart={start} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}